import type { Cedear } from "@/lib/cedears"
import { parseRatio } from "@/lib/cedears"
import { supportsUsdFairValueMetrics } from "@/lib/cedear-underlying"
import { compareCedearsByTradedValueDesc, tradedValueArs } from "@/lib/home-page"
import { isUsuallyLiquid } from "@/lib/liquid-cedears"

/** The reference CCL is the median of the most traded CEDEARs, so one bad quote can't move it. */
const REFERENCE_SAMPLE = 30
const REFERENCE_MIN = 5

/** Movers below this traded amount are usually a handful of orders. */
export const MOVERS_MIN_TRADED_ARS = 200_000_000

/** Beyond this gap the quote is stale or the ratio is wrong, not a price difference. */
export const UNRELIABLE_GAP_PCT = 15

/** Within this gap a CEDEAR is at a fair price: spread and commissions weigh more. */
export const FAIR_GAP_PCT = 1

/** Pesos per dollar paid when buying the share through its CEDEAR. */
export function impliedCcl(
  cedear: Pick<Cedear, "price" | "Ratio" | "usPrice" | "underlyingCurrency" | "Market">,
): number | null {
  if (!supportsUsdFairValueMetrics(cedear)) return null
  const ratio = parseRatio(cedear.Ratio)
  if (!cedear.price || !cedear.usPrice || ratio === null) return null
  return (cedear.price * ratio) / cedear.usPrice
}

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * Uses today's trades only; the usually liquid CEDEARs, at their last close, stand
 * in just while there are too few trades to take a median.
 */
export function referenceCcl(cedears: readonly Cedear[]): number | null {
  const sorted = [...cedears].sort(compareCedearsByTradedValueDesc)
  const ratesOf = (list: Cedear[]) =>
    list.flatMap((c) => impliedCcl(c) ?? []).slice(0, REFERENCE_SAMPLE)
  const today = ratesOf(sorted.filter((c) => tradedValueArs(c) > 0))
  if (today.length >= REFERENCE_MIN) return median(today)
  const usual = ratesOf(
    sorted.filter((c) => tradedValueArs(c) > 0 || isUsuallyLiquid(c.Cedears)),
  )
  return usual.length >= REFERENCE_MIN ? median(usual) : null
}

/** % above (+) or below (−) the reference dollar; null when it can't be trusted. */
export function gapVsReference(implied: number | null, reference: number | null): number | null {
  if (implied === null || !reference) return null
  const gap = (implied / reference - 1) * 100
  return Math.abs(gap) > UNRELIABLE_GAP_PCT ? null : gap
}

/** No volume anywhere: the round hasn't started and prices are the last close. */
export function isBeforeFirstTrade(cedears: readonly Cedear[]): boolean {
  return cedears.every((c) => tradedValueArs(c) === 0)
}

/** CEDEARs whose change is worth ranking, today or, before the open, at the last close. */
export function rankableMovers(cedears: readonly Cedear[]): Cedear[] {
  const quiet = isBeforeFirstTrade(cedears)
  return cedears.filter((c) => {
    if (!c.pctChange) return false
    const traded = tradedValueArs(c)
    return traded >= MOVERS_MIN_TRADED_ARS || (isUsuallyLiquid(c.Cedears) && (quiet || traded > 0))
  })
}

export type FairPriceVerdict = "fair" | "cheap" | "expensive"

export function fairPriceVerdict(gap: number): FairPriceVerdict {
  if (Math.abs(gap) <= FAIR_GAP_PCT) return "fair"
  return gap < 0 ? "cheap" : "expensive"
}

export type Mover = { ticker: string; pctChange: number }

export type MarketSummary = {
  up: number
  flat: number
  down: number
  headline: string
  referenceCcl: number | null
  tradedArs: number
  /** Share (0–100) of the traded amount in the 20 most traded CEDEARs. */
  top20SharePct: number | null
  gainers: Mover[]
  losers: Mover[]
}

/** "Bajaron dos de cada tres CEDEARs": the day in one sentence. */
export function marketHeadline(up: number, flat: number, down: number): string {
  const total = up + flat + down
  if (total === 0) return "Todavía no hay operaciones"
  if (up === down) return "Subieron tantos CEDEARs como los que bajaron"
  const [verb, count] = up > down ? ["Subieron", up] : ["Bajaron", down]
  const share = count / total
  if (share >= 0.9) return `${verb} casi todos los CEDEARs`
  if (share >= 0.71) return `${verb} tres de cada cuatro CEDEARs`
  if (share >= 0.62) return `${verb} dos de cada tres CEDEARs`
  if (share > 0.5) return `${verb} más de la mitad de los CEDEARs`
  return up > down
    ? "Subieron más CEDEARs de los que bajaron"
    : "Bajaron más CEDEARs de los que subieron"
}

export function summarizeMarket(cedears: readonly Cedear[]): MarketSummary {
  const quiet = isBeforeFirstTrade(cedears)
  const traded = cedears.filter(
    (c) => c.price !== null && c.pctChange !== null && (quiet || tradedValueArs(c) > 0),
  )
  const up = traded.filter((c) => c.pctChange! > 0).length
  const down = traded.filter((c) => c.pctChange! < 0).length
  const flat = traded.length - up - down

  const amounts = cedears.map(tradedValueArs).sort((a, b) => b - a)
  const tradedArs = amounts.reduce((sum, v) => sum + v, 0)
  const top20 = amounts.slice(0, 20).reduce((sum, v) => sum + v, 0)

  const movers = rankableMovers(cedears)
    .map((c) => ({ ticker: c.Cedears, pctChange: c.pctChange! }))
    .sort((a, b) => b.pctChange - a.pctChange)

  return {
    up,
    flat,
    down,
    headline: marketHeadline(up, flat, down),
    referenceCcl: referenceCcl(cedears),
    tradedArs,
    top20SharePct: tradedArs > 0 ? (top20 / tradedArs) * 100 : null,
    gainers: movers.filter((m) => m.pctChange > 0).slice(0, 3),
    losers: movers.filter((m) => m.pctChange < 0).slice(-3).reverse(),
  }
}

const integer = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 })
const signedGap = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
})

export function formatRate(value: number | null): string {
  return value === null ? "—" : `$ ${integer.format(value)}`
}

/** Pesos in millions: 8966123456 → "$ 8.966". Below one million, "< $ 1". */
export function formatMillions(value: number): string {
  if (value <= 0) return "—"
  return value < 1_000_000 ? "< $ 1" : `$ ${integer.format(value / 1_000_000)}`
}

export function formatGap(gap: number | null): string {
  return gap === null ? "—" : `${signedGap.format(gap)}%`
}
