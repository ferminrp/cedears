/**
 * Everyday names. The listing's `Name` mixes styles ("SPDR S&P 500", "ISHARES
 * BITCOIN TRUST", "Amazon.Com, Inc."); these say what the CEDEAR is.
 */
const EVERYDAY_NAMES: Readonly<Record<string, string>> = {
  AAL: "American Airlines",
  ACWI: "Acciones del mundo (iShares)",
  ABT: "Abbott",
  ADBE: "Adobe",
  AMD: "AMD",
  AMZN: "Amazon",
  ANF: "Abercrombie & Fitch",
  AXP: "American Express",
  "BA.C": "Bank of America",
  B: "Barrick Gold",
  BABA: "Alibaba",
  BB: "BlackBerry",
  BMY: "Bristol Myers Squibb",
  BRKB: "Berkshire Hathaway",
  CIBR: "Ciberseguridad (First Trust)",
  COIN: "Coinbase",
  COPX: "Mineras de cobre (Global X)",
  CEG: "Constellation Energy",
  DIA: "Dow Jones (SPDR)",
  DISN: "Disney",
  EEM: "Mercados emergentes (iShares)",
  ETHA: "Ethereum (iShares)",
  EWZ: "Brasil (iShares)",
  FXI: "China (iShares)",
  GDX: "Mineras de oro (VanEck)",
  GE: "General Electric",
  GLD: "Oro (SPDR)",
  GOOGL: "Alphabet (Google)",
  HUT: "Hut 8",
  IBIT: "Bitcoin (iShares)",
  IBM: "IBM",
  IREN: "IREN",
  IVE: "S&P 500 Value (iShares)",
  IVV: "S&P 500 (iShares)",
  IWM: "Russell 2000 (iShares)",
  JMIA: "Jumia",
  JNJ: "Johnson & Johnson",
  JPM: "JPMorgan",
  KEEL: "Bitfarms",
  KO: "Coca-Cola",
  LLY: "Eli Lilly",
  MCD: "McDonald's",
  MELI: "Mercado Libre",
  META: "Meta (Facebook)",
  MSTR: "MicroStrategy",
  NOW: "ServiceNow",
  NU: "Nubank",
  PBR: "Petrobras",
  PEP: "PepsiCo",
  QQQ: "Nasdaq 100 (Invesco)",
  RGTI: "Rigetti Computing",
  RSP: "S&P 500 sin ponderar (Invesco)",
  SLV: "Plata (iShares)",
  SMH: "Semiconductores (VanEck)",
  SPCX: "SpaceX",
  SPXL: "S&P 500 ×3 (Direxion)",
  SPY: "S&P 500 (SPDR)",
  SSO: "S&P 500 ×2 (ProShares)",
  TQQQ: "Nasdaq 100 ×3 (ProShares)",
  TSM: "TSMC",
  UNH: "UnitedHealth",
  UPST: "Upstart",
  URA: "Uranio (Global X)",
  USO: "Petróleo (USO)",
  VEA: "Mercados desarrollados (Vanguard)",
  VIG: "Empresas que suben su dividendo (Vanguard)",
  VIST: "Vista Energy",
  VST: "Vistra",
  VXX: "Volatilidad VIX (iPath)",
  XLE: "Energía de EE.UU. (SPDR)",
  XLF: "Bancos y finanzas de EE.UU. (SPDR)",
  XLK: "Tecnología de EE.UU. (SPDR)",
  XLP: "Consumo básico de EE.UU. (SPDR)",
  XLU: "Servicios públicos de EE.UU. (SPDR)",
  XLV: "Salud de EE.UU. (SPDR)",
}

/** Legal endings that add nothing to recognise the company. */
const LEGAL_SUFFIX =
  /[\s,]+(?:incorporated|inc|corporation|corp|company|co|limited|ltd|plc|n\.?v|s\.?a|s\.?e|a\.?g|s\.?a\.?b\.? de c\.?v|holdings?|class [a-c]|cl [a-c](?: new)?)\.?$/i

export function shortCedearName(cedear: {
  Cedears: string
  Name: string
  TickerOriginal?: string
}): string {
  const everyday = EVERYDAY_NAMES[cedear.Cedears.trim().toUpperCase()]
  if (everyday) return everyday

  const original = cedear.Name.trim()
  let name = original
  for (let i = 0; i < 3; i++) {
    const next = name.replace(LEGAL_SUFFIX, "").trim()
    if (next === name || next === "") break
    name = next
  }
  // "J.P. Morgan & Chase Co." must not end up as "J.P. Morgan &".
  name = name.replace(/[\s,&]+$/, "")
  return name || original || cedear.TickerOriginal?.trim() || cedear.Cedears
}
