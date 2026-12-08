export const SEARCH_TICKER_DEBOUNCE_MS = 900
export const SEARCH_TICKER_MIN_QUERY_LEN = 2
export const SEARCH_TICKER_MAX_TERM_LEN = 100

type SearchTickerParams = {
  search_term: string
  query_len: number
}

type SelectTickerParams = {
  ticker: string
}

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

let lastSearchTermSent: string | null = null

export function normalizeSearchTerm(raw: string): string {
  return raw.trim().toLowerCase().slice(0, SEARCH_TICKER_MAX_TERM_LEN)
}

export function resetSearchTickerDedupForTests() {
  lastSearchTermSent = null
}

function pushGtagCommand(...args: unknown[]) {
  if (typeof window === "undefined") return

  if (typeof window.gtag === "function") {
    window.gtag(...args)
    return
  }

  window.dataLayer ??= []
  window.dataLayer.push(arguments)
}

export function trackSearchTicker(input: { query: string }) {
  const search_term = normalizeSearchTerm(input.query)
  if (search_term.length < SEARCH_TICKER_MIN_QUERY_LEN) return
  if (search_term === lastSearchTermSent) return

  lastSearchTermSent = search_term
  const params: SearchTickerParams = {
    search_term,
    query_len: search_term.length,
  }
  pushGtagCommand("event", "search_ticker", params)
}

export function trackSelectTicker(params: SelectTickerParams) {
  pushGtagCommand("event", "select_ticker", {
    ticker: params.ticker.toUpperCase(),
  })
}
