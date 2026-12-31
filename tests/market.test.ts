import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { Cedear } from "@/lib/cedears"
import { compareCedearsByTradedValueDesc } from "@/lib/home-page"
import { marketStatus, quoteSessionDay } from "@/lib/byma-hours"
import { shortCedearName } from "@/lib/cedear-names"
import {
  fairPriceVerdict,
  formatMillions,
  gapVsReference,
  impliedCcl,
  marketHeadline,
  referenceCcl,
  summarizeMarket,
} from "@/lib/market"
import { getCedearPeers } from "@/lib/similar-cedears"
import { upcomingEvents, type UnderlyingEvent } from "@/lib/underlying-events"

function cedear(partial: Partial<Cedear> & Pick<Cedear, "Cedears">): Cedear {
  return {
    Name: partial.Cedears,
    Market: "NYSE",
    Ratio: "10",
    TickerOriginal: partial.Cedears,
    yahooSymbol: null,
    underlyingCurrency: "USD",
    tags: [],
    price: 1700,
    pctChange: 1,
    volume: 1_000_000,
    usPrice: 10,
    priceMep: null,
    priceCcl: null,
    ...partial,
  }
}

describe("implied dollar", () => {
  it("handles both ratio directions", () => {
    assert.equal(impliedCcl(cedear({ Cedears: "A" })), 1700)
    assert.equal(
      Math.round(impliedCcl(cedear({ Cedears: "ABEV", Ratio: "1:3", price: 13500, usPrice: 2.575 }))!),
      1748,
    )
  })

  it("is null without a USD underlying or a price", () => {
    assert.equal(impliedCcl(cedear({ Cedears: "B3SA3", underlyingCurrency: "BRL" })), null)
    assert.equal(impliedCcl(cedear({ Cedears: "A", price: null })), null)
  })

  it("the reference ignores a broken ratio and needs a minimum sample", () => {
    const good = Array.from({ length: 6 }, (_, i) => cedear({ Cedears: `G${i}` }))
    const broken = cedear({ Cedears: "BAD", Ratio: "1", volume: 9_000_000_000 })
    assert.equal(referenceCcl([...good, broken]), 1700)
    assert.equal(referenceCcl(good.slice(0, 4)), null)
  })

  it("drops last-close quotes once enough CEDEARs traded today", () => {
    const today = Array.from({ length: 5 }, (_, i) => cedear({ Cedears: `T${i}`, price: 1800 }))
    const stale = ["SPY", "IBIT", "NVDA", "MU", "GOOGL", "META"].map((t) =>
      cedear({ Cedears: t, volume: 0 }),
    )
    assert.equal(referenceCcl([...today, ...stale]), 1800)
    assert.equal(referenceCcl([...today.slice(0, 1), ...stale]), 1700)
  })

  it("doesn't call cheap what is a stale quote or a wrong ratio", () => {
    assert.equal(gapVsReference(33, 1744), null)
    assert.equal(gapVsReference(null, 1744), null)
    assert.equal(fairPriceVerdict(gapVsReference(1744, 1744)!), "fair")
    assert.equal(fairPriceVerdict(gapVsReference(1800, 1744)!), "expensive")
    assert.equal(fairPriceVerdict(gapVsReference(1690, 1744)!), "cheap")
  })
})

describe("market summary", () => {
  it("says the day in words that match the counts", () => {
    assert.equal(marketHeadline(126, 10, 241), "Bajaron dos de cada tres CEDEARs")
    assert.equal(marketHeadline(300, 5, 95), "Subieron tres de cada cuatro CEDEARs")
    assert.equal(marketHeadline(99, 0, 1), "Subieron casi todos los CEDEARs")
    assert.equal(marketHeadline(45, 15, 40), "Subieron más CEDEARs de los que bajaron")
    assert.equal(marketHeadline(0, 0, 0), "Todavía no hay operaciones")
  })

  it("leaves illiquid movers and untraded CEDEARs out", () => {
    const summary = summarizeMarket([
      cedear({ Cedears: "BIG", pctChange: 3 }),
      cedear({ Cedears: "TINY", pctChange: 40, volume: 2 }),
      cedear({ Cedears: "DOWN", pctChange: -2 }),
      cedear({ Cedears: "IDLE", pctChange: 0, volume: 0 }),
    ])
    assert.deepEqual(summary.gainers.map((m) => m.ticker), ["BIG"])
    assert.deepEqual(summary.losers.map((m) => m.ticker), ["DOWN"])
    assert.deepEqual([summary.up, summary.flat, summary.down], [2, 0, 1])
  })

  it("before the open, with every volume at 0, shows the last close", () => {
    const usual = ["SPY", "IBIT", "NVDA", "MU", "GOOGL", "META"]
    const all = [
      cedear({ Cedears: "AAL", pctChange: 9, volume: 0, usPrice: 5 }),
      ...usual.map((t, i) => cedear({ Cedears: t, volume: 0, pctChange: i % 2 ? 1 : -1 })),
    ]
    const summary = summarizeMarket(all)
    assert.equal(summary.referenceCcl, 1700)
    assert.equal(summary.tradedArs, 0)
    assert.deepEqual([summary.up, summary.down], [4, 3])
    assert.deepEqual(summary.gainers.map((m) => m.ticker), ["IBIT", "MU", "META"])
    assert.equal([...all].sort(compareCedearsByTradedValueDesc)[0].Cedears, "SPY")
  })

  it("formats millions", () => {
    assert.equal(formatMillions(8_966_123_456), "$ 8.966")
    assert.equal(formatMillions(500_000), "< $ 1")
    assert.equal(formatMillions(0), "—")
  })
})

describe("quoteSessionDay", () => {
  const bar = { date: "2026-12-30", c: 21240 }
  it("keeps the last bar while the price hasn't moved", () => {
    assert.equal(quoteSessionDay(bar, 21240, new Date("2026-12-31T12:00:00Z")), "2026-12-30")
  })
  it("is today once the session started and the price moved", () => {
    assert.equal(quoteSessionDay(bar, 21300, new Date("2026-12-31T15:00:00Z")), "2026-12-31")
  })
  it("never dates a price on a weekend", () => {
    assert.equal(quoteSessionDay(bar, 21300, new Date("2027-01-02T15:00:00Z")), "2026-12-30")
  })
})

describe("shortCedearName", () => {
  const name = (Name: string, Cedears = "X") => shortCedearName({ Cedears, Name })
  it("drops legal endings and keeps the rest", () => {
    assert.equal(name("Micron Technology Inc"), "Micron Technology")
    assert.equal(name("Lam Research Corp"), "Lam Research")
    assert.equal(name("Vista Energy S.A.B. de C.V."), "Vista Energy")
    assert.equal(name("Sandisk Corporation"), "Sandisk")
  })
  it("prefers the everyday name and never returns empty", () => {
    assert.equal(name("Alphabet Inc.", "GOOGL"), "Alphabet (Google)")
    assert.equal(name("", "ZZZ"), "ZZZ")
  })
})

describe("getCedearPeers", () => {
  it("puts rivals first, then the most traded of the category, never itself or unpriced", () => {
    const all = [
      cedear({ Cedears: "KO", tags: ["Consumo básico"] }),
      cedear({ Cedears: "PEP", tags: ["Consumo básico"], volume: 1 }),
      cedear({ Cedears: "MO", tags: ["Consumo básico"], volume: 5_000_000 }),
      cedear({ Cedears: "OLD", tags: ["Consumo básico"], price: null }),
      cedear({ Cedears: "XLP", tags: ["Consumo básico", "ETFs"], volume: 9_000_000 }),
    ]
    assert.deepEqual(getCedearPeers(all[0], all).map((c) => c.Cedears), ["PEP", "MO"])
  })
})

describe("upcomingEvents", () => {
  const event = (partial: Partial<UnderlyingEvent>): UnderlyingEvent => ({
    ticker: "A",
    name: "A",
    yieldPct: 0,
    payDate: null,
    earningsDate: null,
    earningsMoment: null,
    earningsEstimated: true,
    ...partial,
  })
  it("skips past dates and dividends of companies that don't pay", () => {
    const events = [
      event({ ticker: "MELI", payDate: "2018-01-16" }),
      event({ ticker: "KO", payDate: "2027-01-05", yieldPct: 2.8, earningsDate: "2027-02-10" }),
      event({ ticker: "JPM", earningsDate: "2027-01-05", earningsEstimated: false, earningsMoment: "antes" }),
    ]
    const out = upcomingEvents(events, "2026-12-31", ["JPM", "KO"])
    assert.deepEqual(
      out.map((e) => [e.date, e.ticker, e.detail]),
      [
        ["2027-01-05", "JPM", "Antes de la apertura"],
        ["2027-01-05", "KO", "Rinde 2,8% anual"],
        ["2027-02-10", "KO", "Fecha estimada"],
      ],
    )
  })
})

describe("marketStatus", () => {
  const during = new Date("2026-12-31T15:00:00Z")
  it("never says closed during session hours", () => {
    assert.equal(marketStatus("2026-12-31", during), "Mercado abierto")
    assert.equal(marketStatus("2026-12-30", during), "Precios del 30/12/2026")
  })
  it("says closed outside session hours", () => {
    assert.equal(
      marketStatus("2026-12-31", new Date("2026-12-31T21:00:00Z")),
      "Mercado cerrado. Cierre del 31/12/2026",
    )
  })
})
