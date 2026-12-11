import type { Cedear } from "@/lib/cedears"

export type UnderlyingCurrencyFields = Pick<Cedear, "underlyingCurrency" | "Market">

/** ISO-like quote currency of the underlying (from Yahoo metadata or market fallback). */
export function underlyingQuoteCurrency(
  cedear: UnderlyingCurrencyFields,
): string {
  const raw = cedear.underlyingCurrency?.trim().toUpperCase()
  if (raw) return raw
  if (cedear.Market === "B3") return "BRL"
  return "USD"
}

/** Fair USD / MEP premium math only applies when the underlying quotes in USD. */
export function supportsUsdFairValueMetrics(
  cedear: UnderlyingCurrencyFields,
): boolean {
  return underlyingQuoteCurrency(cedear) === "USD"
}

export function underlyingSectionTitle(
  cedear: UnderlyingCurrencyFields,
): string {
  const currency = underlyingQuoteCurrency(cedear)
  return currency === "USD"
    ? "Subyacente (USD)"
    : `Subyacente (${currency})`
}