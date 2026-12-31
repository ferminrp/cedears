import { cache } from "react"
import YahooFinance from "yahoo-finance2"

export type YahooClient = ReturnType<typeof createYahooClient>

/**
 * Never keep a client at module level. It queues requests and shares pending
 * promises, and on Workers one request can't await another's I/O: the queue got
 * stuck and every page that asked Yahoo hung ("code had hung", HTTP 500).
 */
export function createYahooClient() {
  return new YahooFinance({
    suppressNotices: ["yahooSurvey"],
    queue: { concurrency: 4 },
  })
}

/** One client per server render; outside a render, one per call. */
export const getYahooClient = cache(createYahooClient)
