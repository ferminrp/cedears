import type { CedearBase } from "@/lib/get-cedears"

function normalizeTicker(ticker: string): string {
  return ticker.trim().toUpperCase()
}

/**
 * Append repo-local CEDEAR rows until they land in google-sheets-argento.
 * Local rows win over upstream when the BYMA ticker collides.
 */
export function mergeCedearBases(
  upstream: CedearBase[],
  additions: CedearBase[],
): CedearBase[] {
  const byTicker = new Map<string, CedearBase>()
  for (const base of upstream) {
    byTicker.set(normalizeTicker(base.Cedears), base)
  }
  for (const added of additions) {
    byTicker.set(normalizeTicker(added.Cedears), added)
  }
  return [...byTicker.values()]
}