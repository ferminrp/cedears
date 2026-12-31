"use client"

import { useMemo, useRef, useState } from "react"
import { formatRate } from "@/lib/market"
import { formatArs, formatUsd } from "@/lib/cedears"
import type { PricePoint } from "@/lib/price-history"
import { cn } from "@/lib/utils"

type Series = "ars" | "usd" | "ccl"
type Range = "1M" | "6M" | "1A" | "5A" | "Todo"

const RANGES: readonly { id: Range; months: number | null }[] = [
  { id: "1M", months: 1 },
  { id: "6M", months: 6 },
  { id: "1A", months: 12 },
  { id: "5A", months: 60 },
  { id: "Todo", months: null },
]

const WIDTH = 768
const HEIGHT = 280
const PAD_Y = 8

const FORMAT: Record<Series, (value: number) => string> = {
  ars: formatArs,
  usd: formatUsd,
  ccl: formatRate,
}

function formatDay(iso: string): string {
  const [year, month, day] = iso.split("-")
  return `${day}/${month}/${year.slice(2)}`
}

function monthsBefore(iso: string, months: number): string {
  const date = new Date(`${iso}T12:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() - months)
  return date.toISOString().slice(0, 10)
}

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { id: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-[var(--radius-m)] bg-muted p-[3px]">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn(
            "min-h-11 flex-1 rounded-[var(--radius-s)] px-3 text-sm font-medium whitespace-nowrap",
            value === option.id
              ? "bg-background text-foreground shadow-[0_1px_2px_#0000001a]"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function CedearPriceChart({
  ticker,
  tickerOriginal,
  points,
}: {
  ticker: string
  tickerOriginal: string
  points: PricePoint[]
}) {
  const [series, setSeries] = useState<Series>("ars")
  const [range, setRange] = useState<Range>("1A")
  const [hover, setHover] = useState<number | null>(null)
  const plotRef = useRef<HTMLDivElement>(null)

  const available = useMemo(() => {
    const has = (key: Series) => points.filter((p) => p[key] !== null).length >= 2
    return [
      { id: "ars" as const, label: "Pesos" },
      ...(has("usd") ? [{ id: "usd" as const, label: "Dólares" }] : []),
      ...(has("ccl") ? [{ id: "ccl" as const, label: "CCL implícito" }] : []),
    ]
  }, [points])

  const data = useMemo(() => {
    const last = points.at(-1)
    if (!last) return []
    const months = RANGES.find((r) => r.id === range)!.months
    const from = months === null ? "" : monthsBefore(last.date, months)
    return points.flatMap((p) => {
      const value = p[series]
      return value !== null && p.date >= from ? [{ date: p.date, value }] : []
    })
  }, [points, series, range])

  if (points.length < 2) {
    return (
      <p className="text-muted-foreground">
        Todavía no hay suficientes precios de {ticker} para mostrar el gráfico.
      </p>
    )
  }

  const values = data.map((d) => d.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || max || 1
  const x = (i: number) => (data.length > 1 ? (i / (data.length - 1)) * WIDTH : WIDTH / 2)
  const y = (value: number) => PAD_Y + (1 - (value - min) / span) * (HEIGHT - PAD_Y * 2)
  const path = data
    .map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`)
    .join("")

  const format = FORMAT[series]
  const first = data[0]
  const last = data.at(-1)
  const change = first && last ? (last.value / first.value - 1) * 100 : null
  const point = hover !== null ? data[hover] : undefined
  const changeText =
    change === null
      ? ""
      : `${change > 0 ? "+" : change < 0 ? "−" : ""}${Math.abs(change).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%`

  function pick(clientX: number) {
    const box = plotRef.current?.getBoundingClientRect()
    if (!box || data.length === 0) return
    const ratio = Math.min(1, Math.max(0, (clientX - box.left) / box.width))
    setHover(Math.round(ratio * (data.length - 1)))
  }

  return (
    <div className="flex flex-col gap-[var(--space-m)]">
      <div className="flex flex-col gap-[var(--space-s)] sm:flex-row sm:justify-between">
        {available.length > 1 ? (
          <Segmented
            label="Qué mostrar"
            options={available}
            value={series}
            onChange={(value) => {
              setSeries(value)
              setHover(null)
            }}
          />
        ) : null}
        <Segmented
          label="Período"
          options={RANGES.map((r) => ({ id: r.id, label: r.id }))}
          value={range}
          onChange={(value) => {
            setRange(value)
            setHover(null)
          }}
        />
      </div>

      {/* Fixed-height line: reading the chart never moves it. */}
      <p className="flex min-h-6 flex-wrap items-baseline gap-x-[var(--space-s)] text-sm tabular-nums">
        {point ? (
          <>
            <span className="font-medium">{format(point.value)}</span>
            <span className="text-muted-foreground">{formatDay(point.date)}</span>
          </>
        ) : data.length > 1 ? (
          <>
            <span className="font-medium">{changeText}</span>
            <span className="text-muted-foreground">
              {series === "ars"
                ? `${ticker} en pesos`
                : series === "usd"
                  ? `la acción ${tickerOriginal} en dólares`
                  : "el dólar implícito"}{" "}
              desde el {formatDay(first.date)}
            </span>
          </>
        ) : null}
      </p>

      {data.length < 2 ? (
        <p className="flex h-40 items-center text-muted-foreground sm:h-70">
          No hay precios suficientes en este período. Probá con uno más largo.
        </p>
      ) : (
        <>
          <div
            ref={plotRef}
            className="relative h-40 touch-pan-y sm:h-70"
            onPointerMove={(event) => pick(event.clientX)}
            onPointerDown={(event) => pick(event.clientX)}
            onPointerLeave={() => setHover(null)}
          >
            <svg
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={`Gráfico de ${ticker}: ${format(first.value)} el ${formatDay(first.date)}, ${format(last!.value)} el ${formatDay(last!.date)}. Mínimo ${format(min)}, máximo ${format(max)}.`}
              className="size-full"
            >
              {[PAD_Y, HEIGHT / 2, HEIGHT - PAD_Y].map((line) => (
                <line
                  key={line}
                  x1="0"
                  x2={WIDTH}
                  y1={line}
                  y2={line}
                  className="stroke-border"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              <path
                d={path}
                fill="none"
                className="stroke-gui-1"
                strokeWidth="2"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {hover !== null && point ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full bg-gui-1 ring-2 ring-background"
                style={{
                  left: `${(x(hover) / WIDTH) * 100}%`,
                  top: `${(y(point.value) / HEIGHT) * 100}%`,
                }}
              />
            ) : null}
          </div>
          <p className="flex flex-wrap justify-between gap-x-[var(--space-l)] text-xs text-muted-foreground tabular-nums">
            <span>{formatDay(first.date)}: {format(first.value)}</span>
            <span>Mín. {format(min)}</span>
            <span>Máx. {format(max)}</span>
            <span>{formatDay(last!.date)}: {format(last!.value)}</span>
          </p>
        </>
      )}
    </div>
  )
}
