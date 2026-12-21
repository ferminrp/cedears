import assert from "node:assert/strict"
import { describe, it, beforeEach } from "node:test"
import {
  extractYahooPricesFromQuotes,
  getLastGoodYahooUnderlyingPrices,
  getYahooUnderlyingPrices,
  isYahooUnderlyingRefreshIncomplete,
  mergeYahooPricesWithStale,
  quoteYahooChunkWithRetry,
  rememberYahooUnderlyingPrices,
  resetYahooUnderlyingPriceStaleForTests,
  seedYahooUnderlyingPriceStaleForTests,
  type YahooQuoteFn,
  type YahooQuoteObject,
} from "../lib/yahoo-underlying-prices.ts"

function quoteFrom(
  responses: Array<YahooQuoteObject | Error>,
): YahooQuoteFn & { calls: () => number } {
  let calls = 0
  const fn = (async () => {
    const next = responses[Math.min(calls, responses.length - 1)]
    calls++
    if (next instanceof Error) throw next
    return next
  }) as YahooQuoteFn & { calls: () => number }
  fn.calls = () => calls
  return fn
}

describe("yahoo underlying prices", () => {
  beforeEach(() => {
    resetYahooUnderlyingPriceStaleForTests()
  })

  it("merges fresh over stale and fills gaps from last-good", () => {
    const fresh = new Map([
      ["PETR3.SA", 31],
      ["VALE3.SA", 55],
    ])
    const stale = new Map([
      ["PETR3.SA", 30],
      ["EQTL3.SA", 40],
      ["B3SA3.SA", 12],
    ])

    const merged = mergeYahooPricesWithStale(
      ["PETR3.SA", "EQTL3.SA", "ITUB3.SA"],
      fresh,
      stale,
    )

    assert.equal(merged.get("PETR3.SA"), 31)
    assert.equal(merged.get("EQTL3.SA"), 40)
    assert.equal(merged.has("ITUB3.SA"), false)
    assert.equal(merged.has("B3SA3.SA"), false)
  })

  it("does not clear last-good when remembering an empty failed response", () => {
    seedYahooUnderlyingPriceStaleForTests({ "PETR3.SA": 30 })
    rememberYahooUnderlyingPrices(new Map())
    assert.equal(getLastGoodYahooUnderlyingPrices().get("PETR3.SA"), 30)
  })

  it("keeps last-good prices on total yahoo.quote failure", async () => {
    seedYahooUnderlyingPriceStaleForTests({
      "PETR3.SA": 30.5,
      "VALE3.SA": 60,
    })

    const quote = quoteFrom([new Error("yahoo down")])
    const result = await getYahooUnderlyingPrices(["PETR3.SA", "VALE3.SA"], {
      quote,
      retryAttempts: 2,
      retryBackoffMs: 1,
    })

    assert.equal(result.freshCount, 0)
    assert.equal(result.unresolvedCount, 0)
    assert.equal(result.prices.get("PETR3.SA"), 30.5)
    assert.equal(result.prices.get("VALE3.SA"), 60)
    assert.equal(isYahooUnderlyingRefreshIncomplete(result), false)
    assert.ok(quote.calls() >= 2, "retries on failure")
  })

  it("keeps last-good for symbols missing from a partial batch", async () => {
    seedYahooUnderlyingPriceStaleForTests({
      "PETR3.SA": 30,
      "EQTL3.SA": 41,
      "RDOR3.SA": 25,
    })

    const quote = quoteFrom([
      {
        "PETR3.SA": { regularMarketPrice: 31 },
        // EQTL3.SA omitted (empty / missing in response)
        "RDOR3.SA": { regularMarketPrice: Number.NaN },
      },
    ])

    const result = await getYahooUnderlyingPrices(
      ["PETR3.SA", "EQTL3.SA", "RDOR3.SA"],
      { quote, retryAttempts: 1 },
    )

    assert.equal(result.freshCount, 1)
    assert.equal(result.prices.get("PETR3.SA"), 31)
    assert.equal(result.prices.get("EQTL3.SA"), 41, "stale preserved for gap")
    assert.equal(
      result.prices.get("RDOR3.SA"),
      25,
      "invalid fresh price does not wipe last-good",
    )
    assert.equal(isYahooUnderlyingRefreshIncomplete(result), false)
  })

  it("does not treat a total miss with no stale as cacheable", async () => {
    const quote = quoteFrom([new Error("yahoo down"), {}])
    const result = await getYahooUnderlyingPrices(["B3SA3.SA"], {
      quote,
      retryAttempts: 1,
    })

    assert.equal(result.freshCount, 0)
    assert.equal(result.unresolvedCount, 1)
    assert.equal(result.prices.size, 0)
    assert.equal(isYahooUnderlyingRefreshIncomplete(result), true)
  })

  it("marks partial success with unresolved gaps as incomplete (no stale)", async () => {
    const quote = quoteFrom([
      {
        "PETR3.SA": { regularMarketPrice: 31 },
        // VALE3.SA missing from the response and no last-good for it
      },
    ])

    const result = await getYahooUnderlyingPrices(["PETR3.SA", "VALE3.SA"], {
      quote,
      retryAttempts: 1,
    })

    assert.equal(result.freshCount, 1)
    assert.equal(result.unresolvedCount, 1)
    assert.equal(result.prices.get("PETR3.SA"), 31)
    assert.equal(result.prices.has("VALE3.SA"), false)
    assert.equal(
      isYahooUnderlyingRefreshIncomplete(result),
      true,
      "partial fill must not be written over a prior good live snapshot",
    )
  })

  it("recovers and updates last-good when Yahoo responds again", async () => {
    seedYahooUnderlyingPriceStaleForTests({ "ITUB3.SA": 20 })

    const failing = quoteFrom([new Error("timeout")])
    const failed = await getYahooUnderlyingPrices(["ITUB3.SA"], {
      quote: failing,
      retryAttempts: 1,
    })
    assert.equal(failed.prices.get("ITUB3.SA"), 20)

    const ok = quoteFrom([{ "ITUB3.SA": { regularMarketPrice: 22.5 } }])
    const recovered = await getYahooUnderlyingPrices(["ITUB3.SA"], {
      quote: ok,
      retryAttempts: 1,
    })

    assert.equal(recovered.freshCount, 1)
    assert.equal(recovered.prices.get("ITUB3.SA"), 22.5)

    const after = await getYahooUnderlyingPrices(["ITUB3.SA"], {
      quote: quoteFrom([new Error("down again")]),
      retryAttempts: 1,
    })
    assert.equal(after.prices.get("ITUB3.SA"), 22.5, "new last-good used")
  })

  it("extracts only finite regularMarketPrice values", () => {
    const prices = extractYahooPricesFromQuotes(["A", "B", "C"], {
      A: { regularMarketPrice: 10 },
      B: { regularMarketPrice: Number.NaN },
      C: undefined,
    })
    assert.deepEqual([...prices.entries()], [["A", 10]])
  })

  it("retries quote failures then succeeds without retry on happy path", async () => {
    const flaky = quoteFrom([
      new Error("blip"),
      { "VALE3.SA": { regularMarketPrice: 58 } },
    ])
    const quotes = await quoteYahooChunkWithRetry(flaky, ["VALE3.SA"], {
      attempts: 2,
      backoffMs: 1,
    })
    assert.equal(quotes["VALE3.SA"]?.regularMarketPrice, 58)
    assert.equal(flaky.calls(), 2)

    const happy = quoteFrom([{ "VALE3.SA": { regularMarketPrice: 59 } }])
    await quoteYahooChunkWithRetry(happy, ["VALE3.SA"], {
      attempts: 2,
      backoffMs: 1,
    })
    assert.equal(happy.calls(), 1)
  })
})
