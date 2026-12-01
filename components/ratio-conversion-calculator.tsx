"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import {
  type Cedear,
  fairUsdPrice,
  formatArs,
  formatUsd,
  parseRatio,
} from "@/lib/cedears"
import {
  cedearsToShares,
  sharesToCedears,
  theoreticalArsAtCcl,
} from "@/lib/ratios"
import { CedearPicker } from "@/components/cedear-picker"
import { Input } from "@/components/ui/input"

const numericCell = "text-right font-mono tabular-nums text-sm"

function parsePositiveInput(value: string): number | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const parsed = Number(trimmed.replace(",", "."))
  if (!Number.isFinite(parsed) || parsed < 0) return null
  return parsed
}

export function RatioConversionCalculator({
  cedears,
  cclAverage,
  cclAvailable,
}: {
  cedears: Cedear[]
  cclAverage: number
  cclAvailable: boolean
}) {
  const [ticker, setTicker] = useState("")
  const [cedearQty, setCedearQty] = useState("10")
  const [shareQty, setShareQty] = useState("")

  const cedear = useMemo(
    () => cedears.find((c) => c.Cedears === ticker) ?? null,
    [cedears, ticker],
  )

  const ratio = cedear ? parseRatio(cedear.Ratio) : null
  const parsedCedears = parsePositiveInput(cedearQty)
  const parsedShares = parsePositiveInput(shareQty)

  const sharesFromCedears =
    cedear && ratio !== null && parsedCedears !== null
      ? cedearsToShares(parsedCedears, ratio)
      : null

  const cedearsFromShares =
    cedear && ratio !== null && parsedShares !== null
      ? sharesToCedears(parsedShares, ratio)
      : null

  const fairUsd = cedear ? fairUsdPrice(cedear) : null
  const theoreticalArs =
    cedear && cclAvailable ? theoreticalArsAtCcl(cedear, cclAverage) : null

  const cclFormatter = useMemo(
    () =>
      new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: "ARS",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }),
    [],
  )

  return (
    <div className="flex flex-col gap-5">
      {cclAvailable ? (
        <p className="text-sm text-muted-foreground text-pretty">
          El precio teórico en pesos usa el CCL implícito promedio (
          {cclFormatter.format(cclAverage)}), como en{" "}
          <Link href="/dolar-cable" className="underline underline-offset-4">
            dólar cable
          </Link>
          .
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          El precio teórico en pesos no está disponible sin cotización CCL.
        </p>
      )}

      <div className="flex flex-col gap-2">
        {/* The selection lives in the label row, which always reserves a 44px
            line. Inserting a "Seleccionado" row above the picker pushed the
            picker and both inputs 52px down right after choosing a CEDEAR. */}
        <div className="flex min-h-11 items-center justify-between gap-3">
          <span className="text-sm font-medium">CEDEAR</span>
          {ticker ? (
            <p className="flex min-w-0 items-center font-mono text-sm">
              <span className="truncate">
                Seleccionado: <strong>{ticker}</strong>
              </span>
              <button
                type="button"
                className="ml-2 min-h-11 shrink-0 text-muted-foreground underline underline-offset-4 hover:text-foreground"
                onClick={() => setTicker("")}
              >
                Cambiar
              </button>
            </p>
          ) : (
            <p className="truncate text-sm text-muted-foreground">
              Elegí uno para ver conversiones y precios
            </p>
          )}
        </div>
        <CedearPicker
          cedears={cedears}
          selected={new Set()}
          onAdd={setTicker}
          placeholder="Buscar por ticker o empresa"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="ratio-cedear-qty" className="text-sm font-medium">
            Cantidad de CEDEARs
          </label>
          <Input
            id="ratio-cedear-qty"
            type="text"
            inputMode="decimal"
            value={cedearQty}
            onChange={(e) => setCedearQty(e.target.value)}
            placeholder="Ej. 10"
          />
          {/* Always rendered (one reserved line) so the result appearing while
              typing doesn't push the price summary down. */}
          <p className={`${numericCell} min-h-5 text-muted-foreground`}>
            {sharesFromCedears !== null ? (
              <>
                ≈ {sharesFromCedears.toLocaleString("es-AR", { maximumFractionDigits: 4 })}{" "}
                acción{sharesFromCedears === 1 ? "" : "es"}
              </>
            ) : null}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="ratio-share-qty" className="text-sm font-medium">
            Cantidad de acciones
          </label>
          <Input
            id="ratio-share-qty"
            type="text"
            inputMode="decimal"
            value={shareQty}
            onChange={(e) => setShareQty(e.target.value)}
            placeholder="Ej. 1"
          />
          <p className={`${numericCell} min-h-5 text-muted-foreground`}>
            {cedearsFromShares !== null ? (
              <>
                ≈{" "}
                {cedearsFromShares.toLocaleString("es-AR", {
                  maximumFractionDigits: 4,
                })}{" "}
                CEDEAR{cedearsFromShares === 1 ? "" : "s"}
              </>
            ) : null}
          </p>
        </div>
      </div>

      {/* Same three rows with or without a CEDEAR ("—" until one is picked),
          so selecting one fills values in place instead of swapping a one-line
          hint for a taller block. */}
      <dl className="grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-muted-foreground">Precio teórico USD (CEDEAR)</dt>
          <dd className={numericCell}>{formatUsd(fairUsd)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-muted-foreground">Precio teórico ARS al CCL</dt>
          <dd className={numericCell}>{formatArs(theoreticalArs)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 sm:col-span-2">
          <dt className="text-muted-foreground">Precio de mercado ARS</dt>
          <dd className={numericCell}>{formatArs(cedear ? cedear.price : null)}</dd>
        </div>
      </dl>
    </div>
  )
}
