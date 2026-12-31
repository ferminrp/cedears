import {
  findTagsBySlug,
  getUniqueTags,
  slugifyTag,
} from "@/lib/cedear-tags"
import type { Cedear } from "@/lib/cedears"
import { compareCedearsByTradedValueDesc } from "@/lib/home-page"

export function getPrimaryCedearTag(cedear: Pick<Cedear, "tags">): string | null {
  const tag = cedear.tags[0]?.trim()
  return tag ? tag : null
}

export function getSimilarCedears(
  current: Cedear,
  all: Cedear[],
  limit = 8,
): Cedear[] {
  const primary = getPrimaryCedearTag(current)
  if (!primary) return []

  const allTags = getUniqueTags(all)
  const matchingTags = findTagsBySlug(allTags, slugifyTag(primary))
  if (matchingTags.length === 0) return []

  const tagSet = new Set(matchingTags)
  const currentTicker = current.Cedears.trim().toUpperCase()

  return all
    .filter(
      (c) =>
        c.Cedears.trim().toUpperCase() !== currentTicker &&
        c.tags.some((t) => tagSet.has(t)),
    )
    .sort(compareCedearsByTradedValueDesc)
    .slice(0, limit)
}

/** Direct competitors, where sharing a category isn't enough to compare. */
const RIVALS: Readonly<Record<string, readonly string[]>> = {
  AAPL: ["MSFT", "GOOGL", "AMZN", "META"],
  AMD: ["NVDA", "INTC", "AVGO", "QCOM"],
  AMZN: ["MELI", "BABA", "WMT", "MSFT"],
  AXP: ["V", "MA", "PYPL", "JPM"],
  GLD: ["SLV", "GDX", "B", "IBIT"],
  GOOGL: ["META", "MSFT", "AMZN", "AAPL"],
  IBIT: ["ETHA", "MSTR", "COIN", "GLD"],
  INTC: ["AMD", "NVDA", "TSM", "QCOM"],
  KO: ["PEP", "MCD", "PG", "WMT"],
  MA: ["V", "AXP", "PYPL", "NU"],
  MCD: ["SBUX", "ARCO", "KO", "YUM"],
  MELI: ["AMZN", "BABA", "NU", "PYPL"],
  META: ["GOOGL", "SNAP", "PINS", "AMZN"],
  MSFT: ["GOOGL", "AMZN", "ORCL", "AAPL"],
  NFLX: ["DISN", "WBD", "SPOT", "AMZN"],
  NVDA: ["AMD", "AVGO", "TSM", "INTC"],
  PEP: ["KO", "PG", "WMT", "MCD"],
  QQQ: ["SPY", "TQQQ", "IWM", "DIA"],
  SPY: ["QQQ", "DIA", "IWM", "RSP"],
  TSLA: ["NIO", "GM", "F", "TM"],
  V: ["MA", "AXP", "PYPL", "NU"],
}

/** CEDEARs worth comparing: known rivals first, then the most traded of the category. */
export function getCedearPeers(current: Cedear, all: Cedear[], limit = 4): Cedear[] {
  const quoted = all.filter((c) => c.price !== null && c.Cedears !== current.Cedears)
  const byTicker = new Map(quoted.map((c) => [c.Cedears, c]))
  const rivals = (RIVALS[current.Cedears] ?? []).flatMap((t) => byTicker.get(t) ?? [])
  // A fund and a company don't compete for the same decision.
  const isFund = (c: Cedear) => c.tags.includes("ETFs")
  const similar = getSimilarCedears(
    current,
    quoted.filter((c) => isFund(c) === isFund(current) && !rivals.includes(c)),
    limit,
  )
  return [...rivals, ...similar].slice(0, limit)
}
