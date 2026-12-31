export type SearchableCedear = {
  ticker: string
  name: string
  tickerOriginal?: string
  tags?: readonly string[]
}

/** Everyday names that don't appear in the official company name. */
const ALIASES: Readonly<Record<string, readonly string[]>> = {
  AMZN: ["aws"],
  "BA.C": ["bofa"],
  BABA: ["aliexpress"],
  BBV: ["bbva", "banco frances"],
  BRKB: ["warren buffett"],
  DIA: ["dow jones"],
  DISN: ["disneyland"],
  ETHA: ["ether"],
  EWZ: ["brasil"],
  GLD: ["oro"],
  GOOGL: ["google", "youtube"],
  IBIT: ["btc"],
  META: ["facebook", "instagram", "whatsapp"],
  PBR: ["petrobras"],
  PG: ["p&g"],
  QQQ: ["nasdaq 100"],
  SHEL: ["shell"],
  SLV: ["plata"],
  SPCX: ["spacex", "starlink"],
  SPY: ["sp500"],
  TSM: ["tsmc"],
  USO: ["petroleo"],
  XYZ: ["block"],
}

/** Lowercase, no accents, punctuation as spaces ("Petróleo & Gas" → "petroleo gas"). */
export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

const compact = (value: string) => value.replaceAll(" ", "")

/** Ignoring spaces on short queries would match across unrelated words. */
const MIN_COMPACT_LENGTH = 4

function matchesText(text: string, query: string): boolean {
  if (text.includes(query)) return true
  const compactQuery = compact(query)
  return (
    compactQuery.length >= MIN_COMPACT_LENGTH &&
    compact(text).includes(compactQuery)
  )
}

/** Whole words only ("meta" must not match "Metales"), singular or plural. */
function matchesTag(tag: string, query: string): boolean {
  const normalized = normalizeSearchText(tag)
  if (normalized === query) return true
  return normalized
    .split(" ")
    .some((word) => word === query || word === `${query}s` || word === `${query}es`)
}

/**
 * Relevance of a CEDEAR for a query, lower is better; null when it doesn't match.
 * 0 exact ticker, 1 ticker prefix, 2 name or alias starts with it, 3 anywhere in
 * ticker, name or alias, 4 category only.
 */
export function searchRank(cedear: SearchableCedear, query: string): number | null {
  const q = normalizeSearchText(query)
  if (q === "") return query.trim() === "" ? 0 : null

  const tickers = [cedear.ticker, cedear.tickerOriginal ?? ""].map((t) =>
    compact(normalizeSearchText(t)),
  )
  const compactQuery = compact(q)
  if (tickers.includes(compactQuery)) return 0
  if (tickers.some((t) => t.startsWith(compactQuery))) return 1

  const texts = [
    normalizeSearchText(cedear.name),
    ...(ALIASES[cedear.ticker.trim().toUpperCase()] ?? []).map(normalizeSearchText),
  ]
  if (texts.some((t) => t.startsWith(q) || (q.length >= MIN_COMPACT_LENGTH && compact(t).startsWith(compactQuery)))) return 2
  if (tickers.some((t) => t.includes(compactQuery)) || texts.some((t) => matchesText(t, q))) return 3
  if (cedear.tags?.some((tag) => matchesTag(tag, q))) return 4
  return null
}

export function matchesSearch(cedear: SearchableCedear, query: string): boolean {
  return searchRank(cedear, query) !== null
}

/** Matching items, best first. Ties keep the incoming order. */
export function rankBySearch<T>(
  items: readonly T[],
  query: string,
  toSearchable: (item: T) => SearchableCedear,
): T[] {
  return items
    .flatMap((item, index) => {
      const rank = searchRank(toSearchable(item), query)
      return rank === null ? [] : [{ item, index, rank }]
    })
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ item }) => item)
}

export function cedearSearchFields(cedear: {
  Cedears: string
  Name: string
  TickerOriginal: string
  tags: readonly string[]
}): SearchableCedear {
  return {
    ticker: cedear.Cedears,
    name: cedear.Name,
    tickerOriginal: cedear.TickerOriginal,
    tags: cedear.tags,
  }
}
