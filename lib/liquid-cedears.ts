/**
 * Usual top 60 by traded pesos (session of 30/12/2026). The feed resets every
 * volume to 0 before the open, so this order stands in until there are trades.
 */
const LIQUID_CEDEARS = [
  "SPY", "IBIT", "NVDA", "MU", "GOOGL", "TQQQ", "META", "GLD", "SSO", "USO",
  "MSTR", "SNDK", "AMZN", "MSFT", "VIST", "MRNA", "QQQ", "SPCX", "HUT", "TTE",
  "MELI", "TSM", "AVGO", "IREN", "NU", "PLTR", "EWZ", "CIBR", "COIN", "TSLA",
  "KO", "AMD", "ORCL", "BRKB", "RSP", "ETHA", "RGTI", "SPXL", "AAPL", "SATL",
  "IBM", "XLE", "XLV", "VXX", "JPM", "MCD", "IWM", "DIA", "PBR", "BMY",
  "VEA", "IVV", "CRWV", "V", "ASTS", "PEP", "SLV", "UBER", "SMH", "XLF",
]

const RANK = new Map(LIQUID_CEDEARS.map((ticker, i) => [ticker, i]))

/** Position among the usually most traded; Infinity for the rest. */
export function liquidRank(ticker: string): number {
  return RANK.get(ticker) ?? Number.POSITIVE_INFINITY
}

export function isUsuallyLiquid(ticker: string): boolean {
  return RANK.has(ticker)
}
