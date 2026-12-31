/**
 * Upstream `cedears.json` stores a single number and always means "N CEDEARs = 1
 * share". BYMA lists these programs the other way round (1:N, one CEDEAR = N
 * shares; see `data/cedears_byma.md` in google-sheets-argento), so the direction
 * is lost there. Key: BYMA ticker. Value: N as upstream publishes it.
 */
const SHARES_PER_CEDEAR: Readonly<Record<string, string>> = {
  ABEV: "3",
  ARCO: "2",
  BRFS: "3",
  CAAP: "4",
  EBR: "4",
  ELP: "3",
  GGB: "4",
  KEEL: "5",
  NEC1: "3",
  NG: "4",
  RCTB4: "1000",
  SAN: "4",
  SBS: "2",
  SHPW: "2",
  SID: "8",
  SPCE: "2",
}

/**
 * Restores the "1:N" direction. Only rewrites the exact value known to be
 * inverted: if upstream fixes the format or BYMA changes the ratio, the upstream
 * value wins.
 */
export function correctRatio(ticker: string, ratio: string): string {
  const shares = SHARES_PER_CEDEAR[ticker.trim().toUpperCase()]
  return shares !== undefined && ratio.trim() === shares ? `1:${shares}` : ratio
}
