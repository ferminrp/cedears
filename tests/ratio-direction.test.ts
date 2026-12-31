import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { buildCedearFaqs } from "../lib/cedear-faqs.ts"
import {
  type Cedear,
  fairUsdPrice,
  formatRatio,
  parseRatio,
  premiumPct,
  ratioOperation,
  toCsv,
  toMcpRow,
} from "../lib/cedears.ts"
import { estimatedAnnualUsdPerCedear } from "../lib/dividends-shared.ts"
import { toRatiosCsv } from "../lib/ratios.ts"
import { correctRatio } from "../lib/ratio-corrections.ts"

const abev: Cedear = {
  Cedears: "ABEV",
  Name: "Ambev S.A.",
  Market: "NYSE",
  Ratio: correctRatio("ABEV", "3"),
  TickerOriginal: "ABEV",
  yahooSymbol: "ABEV",
  underlyingCurrency: "USD",
  tags: [],
  price: 13500,
  pctChange: 0,
  volume: 402,
  usPrice: 2.58,
  priceMep: 8.22,
  priceCcl: 7.83,
}

describe("ratio direction", () => {
  it("restores 1:N only for the known inverted value", () => {
    assert.equal(correctRatio("ABEV", "3"), "1:3")
    assert.equal(correctRatio("abev ", " 3"), "1:3")
    assert.equal(correctRatio("ABEV", "1:3"), "1:3")
    assert.equal(correctRatio("ABEV", "6"), "6")
    assert.equal(correctRatio("AAPL", "20"), "20")
  })

  it("parses and formats both directions", () => {
    assert.equal(parseRatio("20"), 20)
    assert.equal(parseRatio("20:1"), 20)
    assert.equal(parseRatio("1:4"), 0.25)
    for (const bad of ["", "0", "1:0", "abc", "1:2:3", "-1"]) {
      assert.equal(parseRatio(bad), null, bad)
    }
    assert.equal(formatRatio("20"), "20:1")
    assert.equal(formatRatio("1:3"), "1:3")
    assert.equal(ratioOperation("20"), "÷ 20")
    assert.equal(ratioOperation("1:3"), "× 3")
  })

  it("prices a 1:3 CEDEAR as three shares", () => {
    const fair = fairUsdPrice(abev)
    assert.ok(fair !== null && Math.abs(fair - 7.74) < 1e-9)
    const premium = premiumPct(abev.priceCcl, fair)
    assert.ok(premium !== null && Math.abs(premium) < 2)
    const dividend = estimatedAnnualUsdPerCedear(0.1, abev.Ratio)
    assert.ok(dividend !== null && Math.abs(dividend - 0.3) < 1e-9)
  })

  it("explains the direction in the FAQ and exports it", () => {
    const text = buildCedearFaqs(abev).map((f) => f.answer).join("\n")
    assert.match(text, /ratio de 1:3\. Eso significa que 1 CEDEAR equivale a 3 acciones de ABEV/)
    assert.doesNotMatch(text, /3 CEDEARs equivalen/)
    assert.equal(toMcpRow(abev).Ratio, "1:3")
    // Spreadsheets read "1:3" as a time, so CSV keeps a plain number.
    assert.match(toCsv([abev]), /ABEV,Ambev S\.A\.,NYSE,0\.333333,/)
    assert.match(toRatiosCsv([abev]), /^ABEV,Ambev S\.A\.,0\.333333,/m)
    assert.match(toRatiosCsv([{ ...abev, Ratio: "20" }]), /^ABEV,Ambev S\.A\.,20,/m)
  })
})
