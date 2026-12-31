const AR_TIMEZONE = "America/Argentina/Buenos_Aires"

/** BYMA continuous session (Merval), ART — excludes holidays. */
const SESSION_OPEN = { hour: 11, minute: 0 }
const SESSION_CLOSE = { hour: 17, minute: 0 }

function arParts(date: Date) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: AR_TIMEZONE,
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  })
  const parts = formatter.formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? ""

  return {
    weekday: get("weekday"),
    hour: Number.parseInt(get("hour"), 10),
    minute: Number.parseInt(get("minute"), 10),
  }
}

/** True during BYMA regular cash session (Mon–Fri 11:00–17:00 ART). */
export function isBymaRegularSessionOpen(at: Date = new Date()): boolean {
  const { weekday, hour, minute } = arParts(at)
  if (weekday === "Sat" || weekday === "Sun") return false

  const minutes = hour * 60 + minute
  const openMinutes = SESSION_OPEN.hour * 60 + SESSION_OPEN.minute
  const closeMinutes = SESSION_CLOSE.hour * 60 + SESSION_CLOSE.minute
  return minutes >= openMinutes && minutes < closeMinutes
}

const isoDayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: AR_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** Calendar day in Argentina, YYYY-MM-DD. */
export function arIsoDay(at: Date = new Date()): string {
  return isoDayFormatter.format(at)
}

/**
 * Session a quote belongs to. The quote feed carries no date and the daily bars
 * lag a few hours after the close, so once today's session has started a price that
 * differs from the last bar can only be today's. Holidays keep the last bar.
 */
export function quoteSessionDay(
  lastBar: { date: string; c: number } | undefined,
  livePrice: number | null,
  at: Date = new Date(),
): string | null {
  if (!lastBar) return null
  const today = arIsoDay(at)
  if (lastBar.date >= today || livePrice === null || livePrice === lastBar.c) return lastBar.date
  const { weekday, hour } = arParts(at)
  const started = weekday !== "Sat" && weekday !== "Sun" && hour >= SESSION_OPEN.hour
  return started ? today : lastBar.date
}
