import { cache } from "react"
import { unstable_cache } from "next/cache"
import additionsBundle from "@/data/cedears-additions.json" with { type: "json" }
import { type Cedear } from "@/lib/cedears"
import { correctRatio } from "@/lib/ratio-corrections"
import { mergeCedearBases } from "@/lib/merge-cedear-bases"
import { cedearYahooSymbol } from "@/lib/cedear-yahoo"
import { tryLoad } from "@/lib/try-load"

export type CedearBase = {
  Cedears: string
  Name: string
  Market: string
  Ratio: string
  TickerOriginal: string
  yahooSymbol: string | null
  underlyingCurrency: string | null
  tags: string[]
  yfinanceFetchedAt?: string
}

type LiveQuote = {
  symbol: string
  c: number
  pct_change: number | null
  v: number
}

const DATA_URL =
  "https://raw.githubusercontent.com/ferminrp/google-sheets-argento/refs/heads/main/data/cedears.json?v=2"

const LIVE_QUOTES_URL = "https://data912.com/live/arg_cedears"
const USA_QUOTES_URL = "https://data912.com/live/usa_stocks"
const YAHOO_QUOTE_CHUNK_SIZE = 80

function normalizeSymbol(symbol: string): string {
  return symbol.trim().toUpperCase()
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function parseTags(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((tag): tag is string => typeof tag === "string")
}

function readYfinanceMetadata(
  value: unknown,
): Record<string, unknown> | null {
  if (!isRecord(value)) return null
  const meta = value["yfinance-metadata"]
  return isRecord(meta) ? meta : null
}

function parseYahooSymbol(value: unknown): string | null {
  const meta = readYfinanceMetadata(value)
  if (!meta) return null
  const symbol = meta.yahoo_symbol
  if (typeof symbol !== "string") return null
  const trimmed = symbol.trim()
  return trimmed ? trimmed : null
}

function parseUnderlyingCurrency(value: unknown): string | null {
  const meta = readYfinanceMetadata(value)
  if (!meta) return null
  const currency = meta.currency
  if (typeof currency !== "string") return null
  const trimmed = currency.trim()
  return trimmed ? trimmed : null
}

function parseCedearBase(value: unknown): CedearBase | null {
  if (
    !isRecord(value) ||
    typeof value.Cedears !== "string" ||
    typeof value.Name !== "string" ||
    typeof value.Market !== "string" ||
    typeof value.Ratio !== "string" ||
    typeof value.TickerOriginal !== "string"
  ) {
    return null
  }

  const yfinanceMeta = readYfinanceMetadata(value)
  const fetchedAt =
    yfinanceMeta && typeof yfinanceMeta.fetched_at === "string"
      ? yfinanceMeta.fetched_at
      : undefined

  return {
    Cedears: value.Cedears,
    Name: value.Name,
    Market: value.Market,
    Ratio: correctRatio(value.Cedears, value.Ratio),
    TickerOriginal: value.TickerOriginal,
    yahooSymbol: parseYahooSymbol(value),
    underlyingCurrency: parseUnderlyingCurrency(value),
    tags: parseTags(value.tags),
    yfinanceFetchedAt: fetchedAt,
  }
}

function parseLiveQuote(value: unknown): LiveQuote | null {
  if (!isRecord(value) || typeof value.symbol !== "string") {
    return null
  }
  if (typeof value.c !== "number" || !Number.isFinite(value.c)) {
    return null
  }
  const pctRaw = value.pct_change
  const pct_change =
    typeof pctRaw === "number" && Number.isFinite(pctRaw) ? pctRaw : null
  const volume =
    typeof value.v === "number" && Number.isFinite(value.v) ? value.v : 0
  return {
    symbol: value.symbol,
    c: value.c,
    pct_change,
    v: volume,
  }
}

async function getLiveQuotes(url: string): Promise<Map<string, LiveQuote>> {
  const res = await fetch(url, {
    next: { revalidate: 300 },
  })

  if (!res.ok) {
    throw new Error(`No se pudo obtener precios live (HTTP ${res.status})`)
  }

  const data: unknown = await res.json()
  if (!Array.isArray(data)) {
    throw new Error("Respuesta de precios live inválida")
  }

  const quotes = new Map<string, LiveQuote>()
  for (const item of data) {
    const quote = parseLiveQuote(item)
    if (!quote) continue
    quotes.set(normalizeSymbol(quote.symbol), quote)
  }
  return quotes
}

function quotePrice(
  quotes: Map<string, LiveQuote> | null,
  symbol: string,
): number | null {
  if (!quotes) return null
  return quotes.get(normalizeSymbol(symbol))?.c ?? null
}

function withEmptyQuotes(cedears: CedearBase[]): Cedear[] {
  return cedears.map((c) => ({
    ...c,
    price: null,
    pctChange: null,
    volume: null,
    usPrice: null,
    priceMep: null,
    priceCcl: null,
  }))
}

function mergeQuotes(
  cedears: CedearBase[],
  argQuotes: Map<string, LiveQuote> | null,
  usaQuotes: Map<string, LiveQuote> | null,
): Cedear[] {
  return cedears.map((c) => {
    const ticker = normalizeSymbol(c.Cedears)
    const argQuote = argQuotes?.get(ticker)
    const price = argQuote?.c ?? null
    const pctChange = argQuote?.pct_change ?? null

    return {
      ...c,
      price,
      pctChange,
      volume: argQuote?.v ?? null,
      usPrice: quotePrice(usaQuotes, c.TickerOriginal),
      priceMep: quotePrice(argQuotes, `${ticker}D`),
      priceCcl: quotePrice(argQuotes, `${ticker}C`),
    }
  })
}

function chunkSymbols(symbols: string[], size: number): string[][] {
  const chunks: string[][] = []
  for (let i = 0; i < symbols.length; i += size) {
    chunks.push(symbols.slice(i, i + size))
  }
  return chunks
}

async function getYahooUnderlyingPrices(
  symbols: string[],
): Promise<Map<string, number>> {
  const prices = new Map<string, number>()
  if (symbols.length === 0) return prices

  const { createYahooClient } = await import("@/lib/yahoo-finance")
  const yahooFinance = createYahooClient()

  for (const chunk of chunkSymbols(symbols, YAHOO_QUOTE_CHUNK_SIZE)) {
    try {
      const quotes = await yahooFinance.quote(chunk, {
        fields: ["symbol", "regularMarketPrice"],
        return: "object",
      })

      for (const symbol of chunk) {
        const quote = quotes[symbol]
        const price = quote?.regularMarketPrice
        if (typeof price === "number" && Number.isFinite(price)) {
          prices.set(normalizeSymbol(symbol), price)
        }
      }
    } catch (error) {
      console.error("No se pudieron obtener precios de Yahoo Finance", {
        symbols: chunk,
        error,
      })
    }
  }

  return prices
}

async function fillMissingUsPrices(cedears: Cedear[]): Promise<Cedear[]> {
  const missing = [
    ...new Set(
      cedears
        .filter((c) => c.usPrice === null)
        .map((c) => normalizeSymbol(cedearYahooSymbol(c))),
    ),
  ]
  if (missing.length === 0) return cedears

  let yahooPrices = await getYahooUnderlyingPrices(missing)
  // Nothing at all means the Yahoo session failed, and the result is cached.
  if (yahooPrices.size === 0) yahooPrices = await getYahooUnderlyingPrices(missing)
  if (yahooPrices.size === 0) return cedears

  return cedears.map((c) => {
    if (c.usPrice !== null) return c
    const price = yahooPrices.get(normalizeSymbol(cedearYahooSymbol(c)))
    if (price === undefined) return c
    return { ...c, usPrice: price }
  })
}

async function loadCedearBasesPayload(): Promise<CedearBase[]> {
  const res = await fetch(DATA_URL, {
    next: { revalidate: 86400 },
  })

  if (!res.ok) {
    throw new Error(`No se pudo obtener la lista de CEDEARs (HTTP ${res.status})`)
  }

  const data: unknown = await res.json()
  if (!Array.isArray(data)) {
    throw new Error("Lista de CEDEARs inválida")
  }

  const bases = data.map(parseCedearBase)
  if (!bases.every((base): base is CedearBase => base !== null)) {
    throw new Error("Lista de CEDEARs inválida")
  }

  const localAdditions = additionsBundle.map(parseCedearBase)
  if (!localAdditions.every((base): base is CedearBase => base !== null)) {
    throw new Error("cedears-additions.json inválido")
  }

  return mergeCedearBases(bases, localAdditions)
}

const getCedearBasesCached = unstable_cache(
  loadCedearBasesPayload,
  ["cedear-bases-v3"],
  { revalidate: 86400 },
)

export async function getCedearBases(): Promise<CedearBase[]> {
  return getCedearBasesCached()
}

function normalizeTicker(ticker: string): string {
  return ticker.trim().toUpperCase()
}

export async function getCedearByTicker(ticker: string): Promise<Cedear | null> {
  const normalized = normalizeTicker(ticker)
  const cedears = await getCedears()
  return cedears.find((c) => normalizeTicker(c.Cedears) === normalized) ?? null
}

type CedearsPayload = {
  cedears: Cedear[]
  livePricesFetchedAtIso: string
}

async function loadCedearsPayload(): Promise<CedearsPayload> {
  const livePricesFetchedAtIso = new Date().toISOString()

  const [data, liveResults] = await Promise.all([
    getCedearBases(),
    Promise.allSettled([
      getLiveQuotes(LIVE_QUOTES_URL),
      getLiveQuotes(USA_QUOTES_URL),
    ]),
  ])

  const [argResult, usaResult] = liveResults

  const argQuotes = argResult.status === "fulfilled" ? argResult.value : null
  const usaQuotes = usaResult.status === "fulfilled" ? usaResult.value : null

  if (!argQuotes) {
    console.error(
      "No se pudieron obtener precios AR de data912",
      argResult.status === "rejected" ? argResult.reason : undefined,
    )
  }
  if (!usaQuotes) {
    console.error(
      "No se pudieron obtener precios USA de data912",
      usaResult.status === "rejected" ? usaResult.reason : undefined,
    )
  }

  const merged =
    !argQuotes && !usaQuotes
      ? withEmptyQuotes(data)
      : mergeQuotes(data, argQuotes, usaQuotes)

  const cedears = await fillMissingUsPrices(merged)
  return { cedears, livePricesFetchedAtIso }
}

const getCedearsPayloadCached = unstable_cache(
  loadCedearsPayload,
  ["cedears-live-v5"],
  { revalidate: 300 },
)

export async function getCedearsLivePricesFetchedAt(): Promise<Date | null> {
  const iso = (await getCedearsPayloadCached()).livePricesFetchedAtIso
  const parsed = new Date(iso)
  return Number.isFinite(parsed.getTime()) ? parsed : null
}

export async function tryGetCedearsLivePricesFetchedAt(): Promise<Date | null> {
  return tryLoad(getCedearsLivePricesFetchedAt)
}

export const getCedears = cache(async (): Promise<Cedear[]> => {
  return (await getCedearsPayloadCached()).cedears
})
