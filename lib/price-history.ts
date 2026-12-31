import type { HistoricalBar } from "@/lib/historical"
import { median } from "@/lib/market"

export type PricePoint = {
  date: string
  /** CEDEAR close in pesos. */
  ars: number
  /** Underlying close in USD, split-adjusted. */
  usd: number | null
  /** Pesos per dollar implied by both. */
  ccl: number | null
}

export type DailyClose = { date: string; close: number }

const SPIKE_WINDOW = 5
const SPIKE_FACTOR = 1.5

/** Drops isolated bad prints: a close far from the median of the days around it. */
export function withoutSpikes(bars: readonly HistoricalBar[]): HistoricalBar[] {
  return bars.filter((bar, i) => {
    const around = bars
      .slice(Math.max(0, i - SPIKE_WINDOW), i + SPIKE_WINDOW + 1)
      .map((b) => b.c)
    const mid = median(around)
    return bar.c > 0 && mid !== null && bar.c / mid < SPIKE_FACTOR && mid / bar.c < SPIKE_FACTOR
  })
}

/** The implied dollar can't move this much between sessions: a ratio or split changed. */
const CCL_BREAK = 1.3
/** Holidays differ between markets; an older foreign close is stale. */
const MAX_STALE_DAYS = 6

function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000
}

export function buildPriceSeries(
  bars: readonly HistoricalBar[],
  underlying: readonly DailyClose[],
  ratio: number | null,
): PricePoint[] {
  let cursor = -1
  const points = withoutSpikes(bars).map((bar): PricePoint => {
    while (cursor + 1 < underlying.length && underlying[cursor + 1].date <= bar.date) cursor++
    const close = cursor >= 0 ? underlying[cursor] : undefined
    const usd = close && daysBetween(close.date, bar.date) <= MAX_STALE_DAYS ? close.close : null
    return {
      date: bar.date,
      ars: bar.c,
      usd,
      ccl: usd !== null && ratio !== null ? (bar.c * ratio) / usd : null,
    }
  })

  // The ratio is today's. Before a change the implied dollar is off by its factor.
  let later: number | null = null
  let broken = false
  for (let i = points.length - 1; i >= 0; i--) {
    const { ccl } = points[i]
    if (ccl === null) continue
    if (!broken && later !== null) {
      const step = ccl / later
      broken = step > CCL_BREAK || step < 1 / CCL_BREAK
    }
    if (broken) points[i].ccl = null
    else later = ccl
  }
  return points
}

/** Daily for the last year, weekly before that: same drawing, a fifth of the payload. */
export function thinSeries(points: readonly PricePoint[], dailyDays = 260): PricePoint[] {
  const from = points.length - dailyDays
  return points.filter((_, i) => i >= from || i % 5 === 0)
}

export type PriceBreakdown = { arsPct: number; usdPct: number; cclPct: number }

/** Splits a year of the CEDEAR's peso return into the share in USD and the dollar. */
export function yearBreakdown(points: readonly PricePoint[]): PriceBreakdown | null {
  const last = points.at(-1)
  if (!last || last.usd === null || last.ccl === null) return null
  const target = `${Number(last.date.slice(0, 4)) - 1}${last.date.slice(4)}`
  const first = points.find((p) => p.date >= target)
  if (!first || daysBetween(target, first.date) > 10) return null
  if (first.usd === null || first.ccl === null) return null
  return {
    arsPct: (last.ars / first.ars - 1) * 100,
    usdPct: (last.usd / first.usd - 1) * 100,
    cclPct: (last.ccl / first.ccl - 1) * 100,
  }
}

export function yearRangeUsd(points: readonly PricePoint[]): { min: number; max: number } | null {
  const year = points.slice(-252).flatMap((p) => p.usd ?? [])
  return year.length < 20 ? null : { min: Math.min(...year), max: Math.max(...year) }
}
