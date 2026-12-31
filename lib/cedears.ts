import {
  supportsUsdFairValueMetrics,
  underlyingQuoteCurrency,
} from "@/lib/cedear-underlying"
import { getSiteUrl } from "./site"

export type Cedear = {
  Cedears: string
  Name: string
  Market: string
  Ratio: string
  TickerOriginal: string
  yahooSymbol: string | null
  /** Yahoo `currency` for the underlying quote; null if unknown. */
  underlyingCurrency: string | null
  tags: string[]
  price: number | null
  pctChange: number | null
  volume: number | null
  usPrice: number | null
  priceMep: number | null
  priceCcl: number | null
}

/** CEDEARs per share. Accepts "20", "20:1" and "1:3" (one CEDEAR = 3 shares → 1/3). */
export function parseRatio(ratio: string): number | null {
  const [cedears, shares = "1", ...rest] = ratio.split(":")
  if (rest.length > 0) return null
  const value = Number(cedears) / Number(shares)
  if (!Number.isFinite(value) || value <= 0) return null
  return value
}

/** "20" → "20:1"; ratios that already carry their direction ("1:3") stay as is. */
export function formatRatio(ratio: string): string {
  const trimmed = ratio.trim()
  return trimmed.includes(":") ? trimmed : `${trimmed}:1`
}

/** Shares held by one CEDEAR for 1:N ratios (N > 1); null for the usual N:1. */
export function sharesPerCedear(ratio: string): number | null {
  const value = parseRatio(ratio)
  return value !== null && value < 1 ? Math.round(1 / value) : null
}

/** CEDEARs per share as a plain number: spreadsheets read "1:3" as a time. */
export function ratioCsvValue(ratio: string): string {
  const value = parseRatio(ratio)
  return value === null ? ratio : String(Number(value.toFixed(6)))
}

/** How the ratio turns a per-share amount into a per-CEDEAR one: "÷ 20" or "× 3". */
export function ratioOperation(ratio: string): string {
  const shares = sharesPerCedear(ratio)
  return shares !== null ? `× ${shares}` : `÷ ${parseRatio(ratio) ?? ratio}`
}

export function fairUsdPrice(cedear: Cedear): number | null {
  if (!supportsUsdFairValueMetrics(cedear)) return null
  const ratio = parseRatio(cedear.Ratio)
  if (cedear.usPrice === null || ratio === null) return null
  return cedear.usPrice / ratio
}

export function premiumPct(
  quotedUsd: number | null,
  fairUsd: number | null,
): number | null {
  if (quotedUsd === null || fairUsd === null || fairUsd === 0) return null
  return ((quotedUsd - fairUsd) / fairUsd) * 100
}

export function implicitFxRate(
  arsPrice: number | null,
  usdPrice: number | null,
): number | null {
  if (arsPrice === null || usdPrice === null || usdPrice === 0) return null
  return arsPrice / usdPrice
}

const arsFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const usdFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const brlFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const pctFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
})

const volumeFormatter = new Intl.NumberFormat("es-AR", {
  maximumFractionDigits: 0,
})

export function formatArs(value: number | null): string {
  if (value === null) return "—"
  return arsFormatter.format(value)
}

export function formatUsd(value: number | null): string {
  if (value === null) return "—"
  return usdFormatter.format(value)
}

export function formatBrl(value: number | null): string {
  if (value === null) return "—"
  return brlFormatter.format(value)
}

export function formatUnderlyingPrice(cedear: Cedear): string {
  if (cedear.usPrice === null) return "—"
  return supportsUsdFairValueMetrics(cedear)
    ? formatUsd(cedear.usPrice)
    : formatBrl(cedear.usPrice)
}

export function formatPct(value: number | null): string {
  if (value === null) return "—"
  return `${pctFormatter.format(value)}%`
}

export function pctClassName(value: number | null): string {
  if (value === null || value === 0) return "text-muted-foreground"
  if (value > 0) return "text-success"
  return "text-destructive"
}

export function formatVolume(value: number | null): string {
  if (value === null) return "—"
  return volumeFormatter.format(value)
}

type ColumnKey =
  | keyof Cedear
  | "fairUsd"
  | "premiumMep"

export const CSV_COLUMNS: { key: ColumnKey; label: string }[] = [
  { key: "Cedears", label: "Ticker" },
  { key: "Name", label: "Empresa" },
  { key: "Market", label: "Mercado" },
  { key: "Ratio", label: "Ratio" },
  { key: "TickerOriginal", label: "Ticker original" },
  { key: "price", label: "Precio ARS" },
  { key: "pctChange", label: "Var. %" },
  { key: "volume", label: "Volumen" },
  { key: "usPrice", label: "Precio suby." },
  { key: "priceMep", label: "Precio MEP" },
  { key: "priceCcl", label: "Precio CCL" },
  { key: "fairUsd", label: "Precio justo USD" },
  { key: "premiumMep", label: "Prima %" },
  { key: "tags", label: "Tags" },
]

function cellValue(cedear: Cedear, key: ColumnKey): string {
  switch (key) {
    case "price":
      return formatArs(cedear.price)
    case "pctChange":
      return formatPct(cedear.pctChange)
    case "volume":
      return formatVolume(cedear.volume)
    case "usPrice":
      return formatUnderlyingPrice(cedear)
    case "priceMep":
      return formatUsd(cedear.priceMep)
    case "priceCcl":
      return formatUsd(cedear.priceCcl)
    case "fairUsd":
      return formatUsd(fairUsdPrice(cedear))
    case "premiumMep":
      return formatPct(premiumPct(cedear.priceMep, fairUsdPrice(cedear)))
    case "tags":
      return cedear.tags.length > 0 ? cedear.tags.join(", ") : "—"
    default:
      return String(cedear[key])
  }
}

export function toMarkdown(cedears: Cedear[]): string {
  const header = `| ${CSV_COLUMNS.map((c) => c.label).join(" | ")} |`
  const divider = `| ${CSV_COLUMNS.map(() => "---").join(" | ")} |`
  const rows = cedears.map(
    (c) =>
      `| ${CSV_COLUMNS.map((col) => cellValue(c, col.key).replace(/\|/g, "\\|")).join(" | ")} |`,
  )
  return [header, divider, ...rows].join("\n")
}

export function toMarkdownDocument(cedears: Cedear[]): string {
  const siteUrl = getSiteUrl()
  const generatedAt = new Date().toISOString()
  const preamble = [
    "# Listado de CEDEARs en Argentina",
    "",
    `Fuente: [${siteUrl}/cedears.md](${siteUrl}/cedears.md)`,
    `Generado: ${generatedAt}`,
    `Cantidad: ${cedears.length}`,
    "",
    "Precio ARS = cotización BYMA en pesos. Precio suby. = cotización del activo subyacente en su moneda (USD o BRL en B3). Precio MEP/CCL = cotización del CEDEAR en dólar MEP (tickerD) y cable (tickerC). Precio justo USD y Prima % solo aplican si el subyacente cotiza en USD.",
    "",
    "",
  ].join("\n")

  return `${preamble}${toMarkdown(cedears)}\n`
}

function escapeCsv(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export function toCsv(cedears: Cedear[]): string {
  const header = CSV_COLUMNS.map((c) => escapeCsv(c.label)).join(",")
  const rows = cedears.map((c) =>
    CSV_COLUMNS.map((col) =>
      escapeCsv(col.key === "Ratio" ? ratioCsvValue(c.Ratio) : cellValue(c, col.key)),
    ).join(","),
  )
  return [header, ...rows].join("\n")
}

export type CedearMcpRow = {
  Ticker: string
  Empresa: string
  Mercado: string
  Ratio: string
  "Ticker original": string
  "Precio ARS": number | null
  "Var. %": number | null
  Volumen: number | null
  /** Underlying quote in USD; null when the underlying is not USD-denominated. */
  "Precio US": number | null
  "Precio subyacente": number | null
  "Moneda subyacente": string
  "Precio MEP": number | null
  "Precio CCL": number | null
  "Precio justo USD": number | null
  "Prima %": number | null
  Tags: string[]
}

export const MCP_ROW_COLUMNS: (keyof CedearMcpRow)[] = [
  "Ticker",
  "Empresa",
  "Mercado",
  "Ratio",
  "Ticker original",
  "Precio ARS",
  "Var. %",
  "Volumen",
  "Precio US",
  "Precio subyacente",
  "Moneda subyacente",
  "Precio MEP",
  "Precio CCL",
  "Precio justo USD",
  "Prima %",
  "Tags",
]

export function toMcpRow(cedear: Cedear): CedearMcpRow {
  const fairUsd = fairUsdPrice(cedear)
  const usdUnderlying = supportsUsdFairValueMetrics(cedear)
  return {
    Ticker: cedear.Cedears,
    Empresa: cedear.Name,
    Mercado: cedear.Market,
    Ratio: cedear.Ratio,
    "Ticker original": cedear.TickerOriginal,
    "Precio ARS": cedear.price,
    "Var. %": cedear.pctChange,
    Volumen: cedear.volume,
    "Precio US": usdUnderlying ? cedear.usPrice : null,
    "Precio subyacente": cedear.usPrice,
    "Moneda subyacente": underlyingQuoteCurrency(cedear),
    "Precio MEP": cedear.priceMep,
    "Precio CCL": cedear.priceCcl,
    "Precio justo USD": fairUsd,
    "Prima %": premiumPct(cedear.priceMep, fairUsd),
    Tags: cedear.tags,
  }
}
