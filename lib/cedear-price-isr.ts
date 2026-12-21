import type { Cedear } from "@/lib/cedears"

/**
 * When the underlying quote is missing, skip ISR so a transient Yahoo miss
 * cannot poison `/cedear/[ticker]` for the full `revalidate` window.
 */
export function shouldBypassCedearPriceIsr(
  cedear: Pick<Cedear, "usPrice">,
): boolean {
  return cedear.usPrice === null
}
