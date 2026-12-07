import assert from "node:assert/strict"
import { afterEach, describe, it } from "node:test"
import {
  SEARCH_TICKER_DEBOUNCE_MS,
  SEARCH_TICKER_MAX_TERM_LEN,
  SEARCH_TICKER_MIN_QUERY_LEN,
  normalizeSearchTerm,
  resetSearchTickerDedupForTests,
  trackSearchTicker,
} from "../lib/analytics.ts"

type GtagCall = unknown[]

function installGtagSpy() {
  const calls: GtagCall[] = []
  const previousGtag = globalThis.window?.gtag
  const previousWindow = globalThis.window

  // @ts-expect-error test shim
  globalThis.window = {
    gtag: (...args: unknown[]) => {
      calls.push(args)
    },
    dataLayer: [],
  }

  return {
    calls,
    restore() {
      if (previousWindow === undefined) {
        // @ts-expect-error cleanup
        delete globalThis.window
      } else {
        globalThis.window = previousWindow
        if (previousGtag) globalThis.window.gtag = previousGtag
      }
      resetSearchTickerDedupForTests()
    },
  }
}

afterEach(() => {
  resetSearchTickerDedupForTests()
})

describe("normalizeSearchTerm", () => {
  it("trims, lowercases, and caps length", () => {
    assert.equal(normalizeSearchTerm("  AaPL  "), "aapl")
    assert.equal(
      normalizeSearchTerm("x".repeat(SEARCH_TICKER_MAX_TERM_LEN + 20)).length,
      SEARCH_TICKER_MAX_TERM_LEN,
    )
  })
})

describe("trackSearchTicker", () => {
  it("sends a non-empty search_term and skips short queries", () => {
    const spy = installGtagSpy()
    try {
      trackSearchTicker({ query: "a" })
      assert.equal(spy.calls.length, 0)

      trackSearchTicker({ query: "  AAPL  " })
      assert.equal(spy.calls.length, 1)
      assert.deepEqual(spy.calls[0], [
        "event",
        "search_ticker",
        { search_term: "aapl", query_len: 4 },
      ])
    } finally {
      spy.restore()
    }
  })

  it("dedupes the same normalized term within the session", () => {
    const spy = installGtagSpy()
    try {
      trackSearchTicker({ query: "aapl" })
      trackSearchTicker({ query: "AAPL" })
      trackSearchTicker({ query: " aapl " })
      assert.equal(spy.calls.length, 1)
      assert.equal(
        (spy.calls[0][2] as { search_term: string }).search_term,
        "aapl",
      )
    } finally {
      spy.restore()
    }
  })

  it("keeps debounce in the product range", () => {
    assert.ok(SEARCH_TICKER_DEBOUNCE_MS >= 800)
    assert.ok(SEARCH_TICKER_DEBOUNCE_MS <= 1000)
    assert.equal(SEARCH_TICKER_MIN_QUERY_LEN, 2)
  })
})
