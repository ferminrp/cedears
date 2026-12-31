import { unstable_cache } from "next/cache"
import type { Cedear } from "@/lib/cedears"
import { cedearYahooSymbol } from "@/lib/cedear-yahoo"
import { formatDateInEastern } from "@/lib/dividend-display"
import { shortCedearName } from "@/lib/cedear-names"
import { tryLoad } from "@/lib/try-load"

/** Dividend and earnings facts of the CEDEARs that traded, from Yahoo quotes. */
export type UnderlyingEvent = {
  ticker: string
  name: string
  /** Annual yield, in %. 0 when it doesn't pay. */
  yieldPct: number
  payDate: string | null
  earningsDate: string | null
  earningsMoment: "antes" | "después" | null
  earningsEstimated: boolean
}

const CHUNK_SIZE = 80

function isoDay(value: unknown, timeZone: "UTC" | "ET"): string | null {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return null
  return timeZone === "UTC" ? value.toISOString().slice(0, 10) : formatDateInEastern(value)
}

function easternHour(value: Date): number {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      hour: "numeric",
      hourCycle: "h23",
    }).format(value),
  )
}

async function loadEvents(
  items: { symbol: string; ticker: string; name: string }[],
): Promise<UnderlyingEvent[]> {
  const { createYahooClient } = await import("@/lib/yahoo-finance")
  const yahooFinance = createYahooClient()
  const chunks: string[][] = []
  for (let i = 0; i < items.length; i += CHUNK_SIZE) {
    chunks.push(items.slice(i, i + CHUNK_SIZE).map((item) => item.symbol))
  }
  const quotes = Object.assign(
    {},
    ...(await Promise.all(
      chunks.map((symbols) => yahooFinance.quote(symbols, { return: "object" })),
    )),
  ) as Record<string, unknown>

  const events = items.flatMap((item) => {
    const quote = quotes[item.symbol] as Record<string, unknown> | undefined
    if (!quote) return []
    const yieldPct = typeof quote.dividendYield === "number" ? quote.dividendYield : 0
    const earnings = quote.earningsTimestampStart
    const hour = earnings instanceof Date ? easternHour(earnings) : null
    return [
      {
        ticker: item.ticker,
        name: item.name,
        yieldPct,
        payDate: isoDay(quote.dividendDate, "UTC"),
        earningsDate: isoDay(earnings, "ET"),
        earningsMoment: hour === null ? null : hour < 12 ? ("antes" as const) : ("después" as const),
        earningsEstimated: quote.isEarningsDateEstimate !== false,
      },
    ]
  })
  // An empty answer is a failed request: throw so it is not cached for hours.
  if (events.length === 0) throw new Error("Yahoo no devolvió eventos")
  return events
}

const loadEventsCached = unstable_cache(loadEvents, ["underlying-events-v1"], {
  revalidate: 21600,
})

export async function getUnderlyingEvents(cedears: Cedear[]): Promise<UnderlyingEvent[]> {
  const items = [...cedears]
    .filter((c) => c.price !== null)
    .map((c) => ({
      symbol: cedearYahooSymbol(c).trim().toUpperCase(),
      ticker: c.Cedears,
      name: shortCedearName(c),
    }))
    // Stable order: the arguments are part of the cache key.
    .sort((a, b) => a.ticker.localeCompare(b.ticker))
  if (items.length === 0) return []
  return (await tryLoad(() => loadEventsCached(items))) ?? []
}

export type UpcomingEvent = { date: string; ticker: string; title: string; detail: string }

const yieldFormatter = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 })

/** Next events, soonest first. `order` breaks ties (most traded first). */
export function upcomingEvents(
  events: readonly UnderlyingEvent[],
  todayIso: string,
  order: readonly string[],
  limit = 4,
): UpcomingEvent[] {
  const rank = new Map(order.map((ticker, i) => [ticker, i]))
  return events
    .flatMap((event) => {
      const out: UpcomingEvent[] = []
      if (event.earningsDate && event.earningsDate >= todayIso) {
        out.push({
          date: event.earningsDate,
          ticker: event.ticker,
          title: `${event.name} presenta resultados`,
          detail: event.earningsEstimated
            ? "Fecha estimada"
            : event.earningsMoment === "antes"
              ? "Antes de la apertura"
              : "Después del cierre",
        })
      }
      if (event.payDate && event.payDate >= todayIso && event.yieldPct > 0) {
        out.push({
          date: event.payDate,
          ticker: event.ticker,
          title: `${event.name} paga dividendo`,
          detail: `Rinde ${yieldFormatter.format(event.yieldPct)}% anual`,
        })
      }
      return out
    })
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (rank.get(a.ticker) ?? Infinity) - (rank.get(b.ticker) ?? Infinity),
    )
    .slice(0, limit)
}
