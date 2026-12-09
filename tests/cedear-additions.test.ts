import assert from "node:assert/strict"
import { describe, it } from "node:test"
import additions from "../data/cedears-additions.json" with { type: "json" }
import { mergeCedearBases } from "../lib/merge-cedear-bases.ts"
import type { CedearBase } from "../lib/get-cedears.ts"

const sampleBase = (ticker: string): CedearBase => ({
  Cedears: ticker,
  Name: `Name ${ticker}`,
  Market: "NYSE",
  Ratio: "10",
  TickerOriginal: ticker,
  yahooSymbol: ticker,
  underlyingCurrency: null,
  tags: [],
})

describe("cedear-additions", () => {
  it("merges local rows and lets additions override upstream", () => {
    const merged = mergeCedearBases(
      [sampleBase("AAPL"), sampleBase("QLD")],
      additions as CedearBase[],
    )
    const qld = merged.find((row) => row.Cedears === "QLD")
    assert.ok(qld)
    assert.equal(qld.Name, "ProShares Ultra QQQ")
    assert.equal(qld.Ratio, "15")
    assert.ok(merged.some((row) => row.Cedears === "EQTL3"))
    assert.equal(
      merged.filter((row) => row.Cedears === "AAPL").length,
      1,
    )
  })

  it("ships BRL currency in yfinance metadata for B3 listings", () => {
    const eqtl = (additions as Record<string, unknown>[]).find(
      (row) => row.Cedears === "EQTL3",
    )
    assert.ok(eqtl)
    const meta = eqtl["yfinance-metadata"] as { currency?: string }
    assert.equal(meta.currency, "BRL")
    assert.equal(eqtl.Market, "B3")
  })

  it("ships the five December 2026 listings", () => {
    const tickers = new Set(
      (additions as CedearBase[]).map((row) => row.Cedears),
    )
    for (const ticker of ["QLD", "SSO", "B3SA3", "RDOR3", "EQTL3"]) {
      assert.ok(tickers.has(ticker), `missing ${ticker}`)
    }
  })
})