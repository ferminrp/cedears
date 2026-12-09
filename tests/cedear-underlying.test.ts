import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  supportsUsdFairValueMetrics,
  underlyingQuoteCurrency,
  underlyingSectionTitle,
} from "../lib/cedear-underlying.ts"
import {
  fairUsdPrice,
  toMcpRow,
  type Cedear,
} from "../lib/cedears.ts"

function b3Cedear(overrides: Partial<Cedear> = {}): Cedear {
  return {
    Cedears: "ITUB3",
    Name: "Itaú Unibanco",
    Market: "B3",
    Ratio: "1",
    TickerOriginal: "ITUB3",
    yahooSymbol: "ITUB3.SA",
    underlyingCurrency: "BRL",
    tags: ["Bancos"],
    price: 5000,
    pctChange: 1,
    volume: 1000,
    usPrice: 35.5,
    priceMep: 4.2,
    priceCcl: 4.1,
    ...overrides,
  }
}

function usCedear(): Cedear {
  return {
    Cedears: "AAPL",
    Name: "Apple",
    Market: "NASDAQ",
    Ratio: "10",
    TickerOriginal: "AAPL",
    yahooSymbol: "AAPL",
    underlyingCurrency: "USD",
    tags: ["Tech"],
    price: 10000,
    pctChange: 0.5,
    volume: 500,
    usPrice: 200,
    priceMep: 18,
    priceCcl: 18,
  }
}

describe("underlying currency", () => {
  it("uses Yahoo currency when present", () => {
    assert.equal(underlyingQuoteCurrency(b3Cedear()), "BRL")
    assert.equal(underlyingSectionTitle(b3Cedear()), "Subyacente (BRL)")
  })

  it("falls back to BRL for Market B3 without metadata", () => {
    const c = b3Cedear({ underlyingCurrency: null })
    assert.equal(underlyingQuoteCurrency(c), "BRL")
    assert.equal(supportsUsdFairValueMetrics(c), false)
  })

  it("defaults to USD for US listings", () => {
    const c = usCedear()
    assert.equal(underlyingQuoteCurrency(c), "USD")
    assert.equal(supportsUsdFairValueMetrics(c), true)
    assert.equal(fairUsdPrice(c), 20)
  })

  it("does not compute fair USD or MCP prima for BRL underlyings", () => {
    const c = b3Cedear()
    assert.equal(fairUsdPrice(c), null)
    const row = toMcpRow(c)
    assert.equal(row["Precio US"], null)
    assert.equal(row["Precio subyacente"], 35.5)
    assert.equal(row["Moneda subyacente"], "BRL")
    assert.equal(row["Precio justo USD"], null)
    assert.equal(row["Prima %"], null)
    assert.equal(row["Precio MEP"], 4.2)
  })

  it("keeps USD fields for US underlyings", () => {
    const row = toMcpRow(usCedear())
    assert.equal(row["Precio US"], 200)
    assert.equal(row["Precio justo USD"], 20)
    assert.ok(row["Prima %"] !== null)
  })
})