import type { Cedear } from '@/lib/cedears'
import { liquidRank } from '@/lib/liquid-cedears'

/** Rows rendered on the server (HTML budget); the rest load on demand and the A–Z index links them all. */
export const HOME_TABLE_LIMIT = 25

export const HOME_PAGE_TITLE =
  'Listado de CEDEARs en Argentina: precios, ratios y cotización hoy'

export const HOME_PAGE_DESCRIPTION =
  'Listado de CEDEARs en Argentina con precios en pesos, ratios de conversión y cotización del día. Consultá los más operados y el índice A–Z con enlace a cada ficha.'

export const HOME_INTRO =
  'Acá encontrás un listado de CEDEARs (Certificados de Depósito Argentinos) negociados en BYMA: precios en ARS, ratio y variación diaria de los más operados, y un índice A–Z con enlace a cada ticker. Para explorar el universo completo por temática, usá las categorías.'

/** Pesos traded. `volume` alone counts units, which favors cheap CEDEARs. */
export function tradedValueArs(cedear: Pick<Cedear, 'price' | 'volume'>): number {
  return (cedear.price ?? 0) * (cedear.volume ?? 0)
}

/** Most traded first; before the open, when every volume is 0, the usual order. */
export function compareCedearsByTradedValueDesc(a: Cedear, b: Cedear): number {
  const va = tradedValueArs(a)
  const vb = tradedValueArs(b)
  if (vb !== va) return vb - va
  const ra = liquidRank(a.Cedears)
  const rb = liquidRank(b.Cedears)
  if (ra !== rb) return ra - rb
  return a.Cedears.localeCompare(b.Cedears, 'es')
}

export function selectHomeTableCedears(cedears: Cedear[]): Cedear[] {
  return [...cedears].sort(compareCedearsByTradedValueDesc).slice(0, HOME_TABLE_LIMIT)
}

export type TickerAzGroup = {
  letter: string
  tickers: string[]
}

export function buildTickerAzGroups(cedears: Cedear[]): TickerAzGroup[] {
  const byLetter = new Map<string, string[]>()

  for (const { Cedears: ticker } of cedears) {
    const first = ticker.charAt(0).toUpperCase()
    const letter = /[A-Z]/.test(first) ? first : '#'
    const list = byLetter.get(letter) ?? []
    list.push(ticker)
    byLetter.set(letter, list)
  }

  const letters = [...byLetter.keys()].sort((a, b) => {
    if (a === '#') return 1
    if (b === '#') return -1
    return a.localeCompare(b)
  })

  return letters.map((letter) => ({
    letter,
    tickers: (byLetter.get(letter) ?? []).sort((a, b) => a.localeCompare(b, 'es')),
  }))
}
