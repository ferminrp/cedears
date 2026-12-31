import { unstable_cache } from "next/cache"
import type { DailyClose } from "@/lib/price-history"
import { tryLoad } from "@/lib/try-load"

async function loadHistory(symbol: string, from: string): Promise<DailyClose[]> {
  const { getYahooClient } = await import("@/lib/yahoo-finance")
  const chart = await getYahooClient().chart(symbol, { period1: from, interval: "1d" })
  const closes = chart.quotes.flatMap((quote) =>
    typeof quote.close === "number" && Number.isFinite(quote.close)
      ? [{ date: quote.date.toISOString().slice(0, 10), close: quote.close }]
      : [],
  )
  // An empty answer is a failed request: throw so it is not cached.
  if (closes.length === 0) throw new Error(`Yahoo no devolvió histórico de ${symbol}`)
  return closes
}

const loadHistoryCached = unstable_cache(loadHistory, ["underlying-history-v1"], {
  revalidate: 14400,
})

/** Daily closes of the underlying in its own currency; [] when unavailable. */
export async function getUnderlyingHistory(symbol: string, from: string): Promise<DailyClose[]> {
  return (await tryLoad(() => loadHistoryCached(symbol.trim().toUpperCase(), from))) ?? []
}
