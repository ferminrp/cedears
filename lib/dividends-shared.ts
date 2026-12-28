import type { DividendFrequencyLabel } from "@/lib/dividend-display"
import { parseRatio } from "@/lib/cedears"

export function estimatedAnnualUsdPerCedear(
  rate: number | null,
  ratio: string,
): number | null {
  if (rate === null) return null
  const ratioValue = parseRatio(ratio)
  if (ratioValue === null) return null
  return rate / ratioValue
}

export type CedearDividendRow = {
  cedear: string
  name: string
  market: string
  tickerOriginal: string
  ratio: string
  dividendYield: number | null
  dividendRateUsd: number | null
  estimatedCedearUsd: number | null
  frequency: DividendFrequencyLabel
  exDividendDate: string | null
  dividendPaymentDate: string | null
}

export type DividendsTableData = {
  rows: CedearDividendRow[]
  asOfDate: string
  loadFailed: boolean
}

export function compareByExDateAsc(a: CedearDividendRow, b: CedearDividendRow): number {
  const exA = a.exDividendDate ?? "9999-12-31"
  const exB = b.exDividendDate ?? "9999-12-31"
  const aMissing = a.exDividendDate === null
  const bMissing = b.exDividendDate === null
  if (aMissing && !bMissing) return 1
  if (!aMissing && bMissing) return -1
  if (exA !== exB) return exA.localeCompare(exB)
  return a.cedear.localeCompare(b.cedear)
}

export function filterDividendRows(
  rows: CedearDividendRow[],
  query: string,
): CedearDividendRow[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return rows
  return rows.filter(
    (row) =>
      row.cedear.toLowerCase().includes(normalized) ||
      row.name.toLowerCase().includes(normalized) ||
      row.tickerOriginal.toLowerCase().includes(normalized),
  )
}

export function filterDividendRowsByFrequency(
  rows: CedearDividendRow[],
  frequencyFilter: string | null,
): CedearDividendRow[] {
  if (!frequencyFilter || frequencyFilter === "todas") return rows
  if (frequencyFilter === "semestral-anual") {
    return rows.filter(
      (row) => row.frequency === "Semestral" || row.frequency === "Anual",
    )
  }
  const map: Record<string, DividendFrequencyLabel> = {
    mensual: "Mensual",
    trimestral: "Trimestral",
  }
  const target = map[frequencyFilter]
  if (!target) return rows
  return rows.filter((row) => row.frequency === target)
}

export function toDividendsCsv(rows: CedearDividendRow[]): string {
  const header =
    "Ticker,Empresa,Subyacente,Ratio,Yield,Frecuencia,ExDate,Pago,CobroEstimadoUSD\n"
  const lines = rows.map((row) => {
    const fields = [
      row.cedear,
      row.name,
      row.tickerOriginal,
      row.ratio,
      row.dividendYield !== null ? String(row.dividendYield) : "",
      row.frequency ?? "",
      row.exDividendDate ?? "",
      row.dividendPaymentDate ?? "",
      row.estimatedCedearUsd !== null ? String(row.estimatedCedearUsd) : "",
    ]
    return fields
      .map((value) => `"${String(value).replace(/"/g, '""')}"`)
      .join(",")
  })
  return header + lines.join("\n") + "\n"
}

/**
 * Protects the #1 query «cedears que pagan dividendos»; adds calendario + USD.
 * Template appends " | CEDEARs Argentina".
 */
export const DIVIDENDOS_PAGE_TITLE =
  "CEDEARs que pagan dividendos: calendario en USD"

export const DIVIDENDOS_PAGE_H1 = "CEDEARs que pagan dividendos"

export const DIVIDENDOS_TABLE_H2 = "Calendario de dividendos"

export const DIVIDENDOS_INTRO =
  "Calendario de dividendos CEDEARs 2026–2027: yield, filtro mensual y fechas ex-dividendo/pago. Cobro habitual en dólares. Abrí un ticker para la ficha."

/** CTR copy for GSC intents: dólares, mensuales, calendario, 2026. */
export const DIVIDENDOS_META_DESCRIPTION =
  "CEDEARs que pagan dividendos: calendario 2026 con yield, fechas y filtro mensual. Dividendos en dólares acreditados en tu ALyC desde Argentina."

export const DIVIDENDOS_HOW_IT_WORKS = [
  "El dividendo lo paga la empresa o el fondo en el exterior y se acredita en dólares en tu cuenta de la ALyC, en proporción a tu tenencia y al ratio del CEDEAR.",
  "Para cobrarlo tenés que tener el CEDEAR en cartera antes de la fecha ex-dividendo del subyacente.",
  "En origen (por ejemplo, Estados Unidos) suele aplicarse una retención típica del 30% sobre el dividendo bruto; el neto que ves en cuenta depende de tu situación y del broker.",
  "En Argentina, el tratamiento impositivo depende de tu caso: consultá con tu contador.",
  "Esto no es asesoramiento legal, impositivo ni financiero.",
] as const

export const DIVIDENDOS_FAQ = [
  {
    question: "¿Qué CEDEARs pagan dividendos?",
    answer:
      "Los que tienen subyacente con yield positivo. Esta tabla es el calendario de esos CEDEARs: yield, frecuencia estimada y próximas fechas. El listado completo de tickers está en el índice y en categorías.",
  },
  {
    question: "¿Hay CEDEARs que pagan dividendos todos los meses?",
    answer:
      "Sí: algunos subyacentes pagan con frecuencia mensual. Usá el filtro «Mensual» en la tabla para ver solo esos CEDEARs. La frecuencia es una estimación del historial reciente; el emisor puede cambiar el calendario.",
  },
  {
    question: "¿Los dividendos de CEDEARs se pagan en dólares?",
    answer:
      "El flujo habitual es en dólares acreditados en tu cuenta local en la ALyC, según tu tenencia y el ratio del CEDEAR. No recibís la acción en el exterior. El neto puede verse afectado por retenciones en origen.",
  },
  {
    question: "¿Qué es el calendario de dividendos (ex-dividendo y pago)?",
    answer:
      "Muestra las próximas fechas estimadas del subyacente: la ex-dividendo (desde cuándo quien compra ya no cobra ese pago) y la de pago. Para cobrarlo con un CEDEAR tenés que figurar como tenedor antes de la ex-dividendo, según tu ALyC.",
  },
  {
    question: "¿El calendario cubre 2026 y 2027?",
    answer:
      "Mostramos las próximas fechas publicadas o estimadas por la fuente de mercado (Yahoo Finance), que suelen caer en 2026 o 2027 según el emisor. No inventamos montos ni fechas: si no hay dato, la celda queda vacía o sin fecha.",
  },
  {
    question: "¿Cómo se cobran y qué retenciones aplican?",
    answer:
      "Los acredita tu ALyC cuando llega el dividendo del subyacente. En origen (p. ej. EE.UU.) suele haber retención sobre el bruto; en Argentina el tratamiento impositivo depende de tu caso. Consultá con un contador: esto no es asesoramiento fiscal.",
  },
  {
    question: "¿Cuánto cobro por CEDEAR?",
    answer:
      "De forma estimada, el dividendo anual en USD del subyacente dividido el ratio del CEDEAR (columna «Cobro est.»). El monto real por evento depende del calendario de pagos y de retenciones.",
  },
] as const
