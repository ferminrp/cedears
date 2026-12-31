"use client"

import { useId, useState } from "react"
import { formatArs } from "@/lib/cedears"

const integer = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 })
const shares = new Intl.NumberFormat("es-AR", { maximumSignificantDigits: 3 })

const MAX_DIGITS = 12

/** How many CEDEARs a peso amount buys, and what share of the stock that is. */
export function CedearBuyCalculator({
  name,
  price,
  cedearsPerShare,
}: {
  name: string
  price: number
  cedearsPerShare: number | null
}) {
  const [amount, setAmount] = useState(100_000)
  const id = useId()
  const units = Math.floor(amount / price)
  const spent = units * price
  const shareCount = cedearsPerShare === null ? null : units / cedearsPerShare

  return (
    <div className="flex flex-col gap-[var(--space-s)]">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        Monto en pesos
      </label>
      <div className="relative">
        <span aria-hidden="true" className="absolute top-1/2 left-[var(--space-l)] -translate-y-1/2 font-medium">
          $
        </span>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={amount === 0 ? "" : integer.format(amount)}
          placeholder="0"
          onChange={(event) =>
            setAmount(Number(event.target.value.replace(/\D/g, "").slice(0, MAX_DIGITS)))
          }
          className="h-12 w-full rounded-[var(--radius-m)] bg-background pr-[var(--space-l)] pl-9 text-base font-medium tabular-nums shadow-[inset_0_0_0_1px_var(--neutral-6)]"
        />
      </div>
      <p aria-live="polite" className="min-h-12 text-pretty tabular-nums">
        {amount === 0 ? (
          "Escribí cuánto querés invertir."
        ) : units === 0 ? (
          <>No alcanza para uno: cada CEDEAR sale {formatArs(price)}.</>
        ) : (
          <>
            Son <strong className="font-semibold">{integer.format(units)} {units === 1 ? "CEDEAR" : "CEDEARs"}</strong> por{" "}
            {formatArs(spent)}
            {shareCount !== null
              ? `, o ${shares.format(shareCount)} ${shareCount === 1 ? "acción" : "acciones"} de ${name}`
              : ""}
            . Te sobran {formatArs(amount - spent)}, sin contar comisiones.
          </>
        )}
      </p>
    </div>
  )
}
