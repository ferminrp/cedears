/**
 * Yahoo Finance underlying quotes with stale-while-error fallback.
 *
 * Transient quote() failures (common for B3 `.SA` symbols that data912 does not
 * cover) must not wipe the last known good prices. Empty/failed responses never
 * replace the in-memory last-good map.
 */

const DEFAULT_CHUNK_SIZE = 80
const DEFAULT_RETRY_ATTEMPTS = 2
const DEFAULT_RETRY_BACKOFF_MS = 50

export type YahooQuoteObject = Record<
  string,
  { regularMarketPrice?: number } | undefined
>

export type YahooQuoteFn = (
  symbols: string[],
  options: { fields: string[]; return: "object" },
) => Promise<YahooQuoteObject>

export type YahooUnderlyingPricesResult = {
  prices: Map<string, number>
  /** Count of symbols priced from a successful Yahoo response this call. */
  freshCount: number
  /** Requested symbols still missing after merging last-good stale prices. */
  unresolvedCount: number
  /** True when at least one Yahoo request was attempted. */
  attempted: boolean
}

let lastGoodYahooPrices = new Map<string, number>()

export function normalizeYahooSymbol(symbol: string): string {
  return symbol.trim().toUpperCase()
}

export function resetYahooUnderlyingPriceStaleForTests(): void {
  lastGoodYahooPrices = new Map()
}

export function seedYahooUnderlyingPriceStaleForTests(
  prices: Record<string, number>,
): void {
  lastGoodYahooPrices = new Map(
    Object.entries(prices).map(([symbol, price]) => [
      normalizeYahooSymbol(symbol),
      price,
    ]),
  )
}

export function getLastGoodYahooUnderlyingPrices(): Map<string, number> {
  return new Map(lastGoodYahooPrices)
}

export function chunkSymbols(symbols: string[], size: number): string[][] {
  const chunks: string[][] = []
  for (let i = 0; i < symbols.length; i += size) {
    chunks.push(symbols.slice(i, i + size))
  }
  return chunks
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Retries only on failure. Happy path is a single quote() call.
 */
export async function quoteYahooChunkWithRetry(
  quote: YahooQuoteFn,
  chunk: string[],
  options?: { attempts?: number; backoffMs?: number },
): Promise<YahooQuoteObject> {
  const attempts = options?.attempts ?? DEFAULT_RETRY_ATTEMPTS
  const backoffMs = options?.backoffMs ?? DEFAULT_RETRY_BACKOFF_MS
  let lastError: unknown

  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await quote(chunk, {
        fields: ["symbol", "regularMarketPrice"],
        return: "object",
      })
    } catch (error) {
      lastError = error
      if (attempt < attempts - 1) {
        await sleep(backoffMs * (attempt + 1))
      }
    }
  }

  throw lastError
}

export function extractYahooPricesFromQuotes(
  chunk: string[],
  quotes: YahooQuoteObject,
): Map<string, number> {
  const prices = new Map<string, number>()
  for (const symbol of chunk) {
    const price = quotes[symbol]?.regularMarketPrice
    if (typeof price === "number" && Number.isFinite(price)) {
      prices.set(normalizeYahooSymbol(symbol), price)
    }
  }
  return prices
}

/**
 * Prefer fresh Yahoo prices; fill gaps from last-good stale without inventing
 * prices for symbols that were never seen.
 */
export function mergeYahooPricesWithStale(
  requestedSymbols: string[],
  fresh: Map<string, number>,
  stale: Map<string, number>,
): Map<string, number> {
  const out = new Map<string, number>()
  for (const symbol of requestedSymbols) {
    const key = normalizeYahooSymbol(symbol)
    const freshPrice = fresh.get(key)
    if (freshPrice !== undefined) {
      out.set(key, freshPrice)
      continue
    }
    const stalePrice = stale.get(key)
    if (stalePrice !== undefined) {
      out.set(key, stalePrice)
    }
  }
  return out
}

/**
 * Updates last-good only with successful prices. An empty map is a no-op so a
 * failed refresh cannot clear prior values.
 */
export function rememberYahooUnderlyingPrices(
  fresh: Map<string, number>,
): void {
  if (fresh.size === 0) return
  for (const [symbol, price] of fresh) {
    lastGoodYahooPrices.set(symbol, price)
  }
}

export async function getYahooUnderlyingPrices(
  symbols: string[],
  deps?: {
    quote?: YahooQuoteFn
    chunkSize?: number
    retryAttempts?: number
    retryBackoffMs?: number
  },
): Promise<YahooUnderlyingPricesResult> {
  const unique = [
    ...new Set(
      symbols.map(normalizeYahooSymbol).filter((symbol) => symbol.length > 0),
    ),
  ]

  if (unique.length === 0) {
    return {
      prices: new Map(),
      freshCount: 0,
      unresolvedCount: 0,
      attempted: false,
    }
  }

  let quote = deps?.quote
  if (!quote) {
    const { yahooFinance } = await import("@/lib/yahoo-finance")
    quote = yahooFinance.quote.bind(yahooFinance)
  }

  const chunkSize = deps?.chunkSize ?? DEFAULT_CHUNK_SIZE
  const fresh = new Map<string, number>()

  for (const chunk of chunkSymbols(unique, chunkSize)) {
    try {
      const quotes = await quoteYahooChunkWithRetry(quote, chunk, {
        attempts: deps?.retryAttempts,
        backoffMs: deps?.retryBackoffMs,
      })
      const extracted = extractYahooPricesFromQuotes(chunk, quotes)
      for (const [symbol, price] of extracted) {
        fresh.set(symbol, price)
      }
    } catch (error) {
      console.error("No se pudieron obtener precios de Yahoo Finance", {
        symbols: chunk,
        error,
      })
    }
  }

  rememberYahooUnderlyingPrices(fresh)
  const prices = mergeYahooPricesWithStale(unique, fresh, lastGoodYahooPrices)
  const unresolvedCount = unique.filter((symbol) => !prices.has(symbol)).length

  return {
    prices,
    freshCount: fresh.size,
    unresolvedCount,
    attempted: true,
  }
}

/**
 * True when Yahoo was required and at least one requested symbol still has no
 * price after merging fresh + last-good stale. Partial batch successes must not
 * write a live snapshot that would replace previously good `usPrice` values
 * with null in KV.
 */
export function isYahooUnderlyingRefreshIncomplete(
  result: YahooUnderlyingPricesResult,
): boolean {
  return result.attempted && result.unresolvedCount > 0
}
