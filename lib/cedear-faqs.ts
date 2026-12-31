import type { ReactNode } from "react"
import { supportsUsdFairValueMetrics } from "@/lib/cedear-underlying"
import {
  type Cedear,
  fairUsdPrice,
  formatArs,
  formatPct,
  formatRatio,
  formatUnderlyingPrice,
  formatUsd,
  parseRatio,
  sharesPerCedear,
} from "@/lib/cedears"

export type CedearFaq = {
  question: string
  /** Plain text; used for FAQPage JSON-LD. */
  answer: string
  /** Optional rich rendering (links) of the same text. */
  answerNode?: ReactNode
}

export function buildCedearFaqs(cedear: Cedear): CedearFaq[] {
  const usdFairValue = supportsUsdFairValueMetrics(cedear)
  const fairUsd = fairUsdPrice(cedear)
  const shares = sharesPerCedear(cedear.Ratio)
  const equivalenceText =
    shares !== null
      ? `1 CEDEAR equivale a ${shares} acciones de ${cedear.TickerOriginal}`
      : `${parseRatio(cedear.Ratio) ?? cedear.Ratio} CEDEARs equivalen a 1 acción de ${cedear.TickerOriginal}`
  const fairUsdMethodText =
    shares !== null
      ? `se calcula multiplicando el precio de ${cedear.TickerOriginal} por las ${shares} acciones que representa cada CEDEAR`
      : `se calcula dividiendo el precio de ${cedear.TickerOriginal} por el ratio (${parseRatio(cedear.Ratio) ?? cedear.Ratio})`
  const priceText =
    cedear.price !== null ? formatArs(cedear.price) : "sin cotización disponible"
  const underlyingPriceText =
    cedear.usPrice !== null
      ? formatUnderlyingPrice(cedear)
      : "sin cotización disponible"
  const fairUsdText =
    fairUsd !== null ? formatUsd(fairUsd) : "sin datos suficientes"
  const pctText =
    cedear.pctChange !== null ? formatPct(cedear.pctChange) : "sin variación disponible"

  const faqs: CedearFaq[] = [
    {
      question: `¿Existe CEDEAR de ${cedear.TickerOriginal} en Argentina?`,
      answer: `Sí, existe el CEDEAR de ${cedear.TickerOriginal} (${cedear.Name}) en la Bolsa de Comercio de Buenos Aires (BYMA). Su ticker local es ${cedear.Cedears}.`,
    },
    {
      question: `¿Cuál es el ticker del CEDEAR de ${cedear.Name}?`,
      answer: `El ticker del CEDEAR de ${cedear.Name} en Argentina es ${cedear.Cedears}. La acción subyacente cotiza en ${cedear.Market} con el símbolo ${cedear.TickerOriginal}.`,
    },
    {
      question: `¿Cuál es el ratio del CEDEAR ${cedear.Cedears}?`,
      answer: `El CEDEAR ${cedear.Cedears} tiene un ratio de ${formatRatio(cedear.Ratio)}. Eso significa que ${equivalenceText}.`,
    },
    {
      question: `¿Cuánto vale el CEDEAR ${cedear.Cedears} hoy?`,
      answer: `El CEDEAR ${cedear.Cedears} cotiza hoy a ${priceText} en pesos argentinos, con una variación diaria de ${pctText}.`,
    },
    {
      question: usdFairValue
        ? `¿Cuánto vale la acción ${cedear.TickerOriginal} en dólares?`
        : `¿Cuánto vale la acción ${cedear.TickerOriginal} en su moneda local?`,
      answer: usdFairValue
        ? `La acción subyacente ${cedear.TickerOriginal} (${cedear.Name}) cotiza a ${underlyingPriceText} en su mercado de origen (${cedear.Market}).`
        : `La acción subyacente ${cedear.TickerOriginal} (${cedear.Name}) cotiza a ${underlyingPriceText} en su mercado de origen (${cedear.Market}). No mostramos precio teórico en USD ni primas MEP/CCL porque el subyacente no cotiza en dólares.`,
    },
    {
      question: `¿Cómo se opera el CEDEAR ${cedear.Cedears} en dólares?`,
      answer: `En BYMA podés operar ${cedear.Cedears} en pesos, ${cedear.Cedears}D en dólar MEP y ${cedear.Cedears}C en dólar cable. Cada modalidad refleja un tipo de cambio distinto.`,
    },
    {
      question: `¿Dónde puedo ver el histórico del CEDEAR ${cedear.Cedears}?`,
      answer: `En esta página encontrás un gráfico con el precio histórico del CEDEAR ${cedear.Cedears} en pesos argentinos, con datos de data912.`,
    },
  ]

  if (usdFairValue) {
    faqs.splice(5, 0, {
      question: `¿Cuál es el precio teórico del CEDEAR ${cedear.Cedears} en dólares?`,
      answer: `El precio teórico del CEDEAR ${cedear.Cedears} ${fairUsdMethodText}. Hoy resulta en ${fairUsdText}.`,
    })
  }

  return faqs
}
