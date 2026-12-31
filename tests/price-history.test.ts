import assert from "node:assert/strict"
import { describe, it } from "node:test"
import type { HistoricalBar } from "@/lib/historical"
import {
  buildPriceSeries,
  thinSeries,
  withoutSpikes,
  yearBreakdown,
  type DailyClose,
} from "@/lib/price-history"

const day = (i: number) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)
const bar = (date: string, c: number): HistoricalBar => ({ date, c, o: c, h: c, l: c, v: 1, dr: 0, sa: 0 })

describe("price history", () => {
  it("drops an isolated bad print and keeps a real move", () => {
    const bars = Array.from({ length: 20 }, (_, i) => bar(day(i), i < 10 ? 100 : 130))
    bars[5] = bar(day(5), 220)
    const clean = withoutSpikes(bars)
    assert.equal(clean.length, 19)
    assert.ok(!clean.some((b) => b.c === 220))
  })

  it("uses the last foreign close on local-only sessions, but not a stale one", () => {
    const usd: DailyClose[] = [{ date: day(0), close: 10 }]
    const points = buildPriceSeries([bar(day(0), 100), bar(day(1), 101), bar(day(9), 102)], usd, 10)
    assert.deepEqual(points.map((p) => p.usd), [10, 10, null])
    assert.equal(points[0].ccl, 100)
  })

  it("hides the implied dollar before a ratio change", () => {
    const bars = Array.from({ length: 30 }, (_, i) => bar(day(i), i < 15 ? 2000 : 1000))
    const usd = bars.map((b) => ({ date: b.date, close: 10 }))
    const points = buildPriceSeries(bars, usd, 10)
    assert.equal(points[14].ccl, null)
    assert.equal(points[15].ccl, 1000)
  })

  it("splits the year into share and dollar, and gives up without a full year", () => {
    const bars = [bar("2025-12-30", 100), bar("2026-12-30", 143)]
    const usd = [
      { date: "2025-12-30", close: 10 },
      { date: "2026-12-30", close: 13 },
    ]
    const breakdown = yearBreakdown(buildPriceSeries(bars, usd, 10))!
    assert.ok(Math.abs((1 + breakdown.usdPct / 100) * (1 + breakdown.cclPct / 100) - 1.43) < 1e-9)
    assert.equal(yearBreakdown(buildPriceSeries(bars.slice(1), usd, 10)), null)
  })

  it("thins only the old part", () => {
    const points = buildPriceSeries(Array.from({ length: 600 }, (_, i) => bar(day(i), 100)), [], null)
    const thin = thinSeries(points, 260)
    assert.deepEqual(thin.slice(-260), points.slice(-260))
    assert.equal(thin.length, 260 + 68)
  })
})
