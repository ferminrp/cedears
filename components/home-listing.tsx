"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  CopyIcon,
  DownloadIcon,
  PinIcon,
  PinOffIcon,
  SlidersHorizontalIcon,
} from "lucide-react"
import { toast } from "sonner"

import { trackSelectTicker } from "@/lib/analytics"
import { shortCedearName } from "@/lib/cedear-names"
import { getUniqueTags } from "@/lib/cedear-tags"
import {
  formatArs,
  formatRatio,
  formatUnderlyingPrice,
  toCsv,
  toMarkdown,
  type Cedear,
} from "@/lib/cedears"
import { compareCedearsByTradedValueDesc, tradedValueArs } from "@/lib/home-page"
import {
  MOVERS_MIN_TRADED_ARS,
  formatGap,
  formatMillions,
  formatRate,
  gapVsReference,
  impliedCcl,
} from "@/lib/market"
import { useLiveCedears } from "@/lib/use-live-cedears"
import { cn } from "@/lib/utils"
import { PriceChange } from "@/components/price-change"
import { TickerLogo } from "@/components/ticker-logo"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const PINNED_STORAGE_KEY = "cedears-pinned"
const PAGE_SIZE = 25
const ALL = "all"

type View = "operados" | "suben" | "bajan" | "etfs" | "dividendos" | "nuevos" | "todos"

const yieldFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

function readPins(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(PINNED_STORAGE_KEY) ?? "[]")
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === "string") : []
  } catch {
    return []
  }
}

function viewRows(
  all: Cedear[],
  view: View,
  yields: Record<string, number>,
  newTickers: readonly string[],
): Cedear[] {
  const byTraded = [...all].sort(compareCedearsByTradedValueDesc)
  switch (view) {
    case "suben":
      return byTraded
        .filter((c) => (c.pctChange ?? 0) > 0 && tradedValueArs(c) >= MOVERS_MIN_TRADED_ARS)
        .sort((a, b) => b.pctChange! - a.pctChange!)
    case "bajan":
      return byTraded
        .filter((c) => (c.pctChange ?? 0) < 0 && tradedValueArs(c) >= MOVERS_MIN_TRADED_ARS)
        .sort((a, b) => a.pctChange! - b.pctChange!)
    case "etfs":
      return byTraded.filter((c) => c.tags.includes("ETFs"))
    case "dividendos":
      return byTraded
        .filter((c) => (yields[c.Cedears] ?? 0) > 0)
        .sort((a, b) => yields[b.Cedears] - yields[a.Cedears])
    case "nuevos":
      return byTraded
        .filter((c) => newTickers.includes(c.Cedears))
        .sort((a, b) => newTickers.indexOf(a.Cedears) - newTickers.indexOf(b.Cedears))
    case "operados":
    case "todos":
      return byTraded
  }
}

const VIEW_NOTES: Partial<Record<View, string>> = {
  suben: "Entre los que operaron más de $ 200 millones hoy.",
  bajan: "Entre los que operaron más de $ 200 millones hoy.",
  dividendos: "Ordenados por rendimiento anual. Uno muy alto suele venir de una caída del precio.",
  nuevos: "Los que se sumaron al listado en los últimos seis meses, del más nuevo al más viejo.",
}

export function HomeListing({
  initialRows,
  pricedCount,
  reference,
  yields,
  newTickers,
}: {
  /** Most traded CEDEARs, rendered on the server. */
  initialRows: Cedear[]
  pricedCount: number
  reference: number | null
  /** Annual dividend yield (%) by ticker. */
  yields: Record<string, number>
  /** Recently listed tickers, newest first. */
  newTickers: string[]
}) {
  const { cedears, failed, load } = useLiveCedears()
  const [view, setView] = useState<View>("operados")
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [market, setMarket] = useState(ALL)
  const [tag, setTag] = useState(ALL)
  const [pins, setPins] = useState<string[]>([])

  useEffect(() => {
    const stored = readPins()
    if (stored.length === 0) return
    setPins(stored)
    load() // a pinned CEDEAR may be outside the server-rendered rows
  }, [load])

  const priced = useMemo(() => cedears?.filter((c) => c.price !== null) ?? null, [cedears])
  const waiting = priced === null && (view !== "operados" || limit > PAGE_SIZE || filtersOpen)

  const rows = useMemo(() => {
    const matching = viewRows(priced ?? initialRows, view, yields, newTickers).filter(
      (c) => (market === ALL || c.Market === market) && (tag === ALL || c.tags.includes(tag)),
    )
    if (pins.length === 0 || view !== "operados") return matching
    const pinned = pins.flatMap((t) => matching.find((c) => c.Cedears === t) ?? [])
    return [...pinned, ...matching.filter((c) => !pins.includes(c.Cedears))]
  }, [priced, initialRows, view, yields, newTickers, market, tag, pins])

  const markets = useMemo(
    () => [...new Set((priced ?? []).map((c) => c.Market).filter(Boolean))].sort(),
    [priced],
  )
  const tags = useMemo(() => getUniqueTags(priced ?? []), [priced])

  const views: { id: View; label: string }[] = [
    { id: "operados", label: "Más operados" },
    { id: "suben", label: "Suben" },
    { id: "bajan", label: "Bajan" },
    { id: "etfs", label: "ETFs" },
    ...(Object.keys(yields).length > 0
      ? [{ id: "dividendos" as const, label: "Pagan dividendos" }]
      : []),
    ...(newTickers.length > 0 ? [{ id: "nuevos" as const, label: "Nuevos" }] : []),
    { id: "todos", label: `Todos (${pricedCount})` },
  ]

  function changeView(next: View) {
    load()
    setView(next)
    setLimit(next === "todos" ? Infinity : PAGE_SIZE)
  }

  function togglePin(ticker: string) {
    setPins((current) => {
      const next = current.includes(ticker)
        ? current.filter((t) => t !== ticker)
        : [ticker, ...current]
      try {
        localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Private mode: the pin lasts until the page closes.
      }
      return next
    })
  }

  async function copy(content: string, label: string) {
    try {
      await navigator.clipboard.writeText(content)
      toast.success(`${label} copiado`, { description: `${rows.length} CEDEARs` })
    } catch {
      toast.error("No se pudo copiar al portapapeles")
    }
  }

  function download(content: string, filename: string, mime: string) {
    const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }))
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = filename
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const visible = rows.slice(0, limit)
  // Before the full download, only the server rows are known.
  const total = priced === null && view === "operados" ? pricedCount : rows.length
  const showYield = view === "dividendos"
  const hasFilters = market !== ALL || tag !== ALL

  return (
    <section aria-labelledby="listado" className="flex flex-col gap-[var(--space-l)]">
      <div className="flex items-end justify-between gap-[var(--space-l)]">
        <h2 id="listado" className="text-[26px] leading-8 font-semibold tracking-[-0.01em]">
          Listado
        </h2>
        <div className="flex gap-[var(--space-l)]">
          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={() => {
              load()
              if (filtersOpen) {
                setMarket(ALL)
                setTag(ALL)
              }
              setFiltersOpen(!filtersOpen)
            }}
            className="inline-flex min-h-11 items-center gap-[var(--space-xs)] text-sm font-medium text-gui-1 hover:underline"
          >
            <SlidersHorizontalIcon aria-hidden="true" className="size-4" />
            {filtersOpen ? "Quitar filtros" : "Filtrar"}
          </button>
          <DropdownMenu onOpenChange={(open) => open && load()}>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center gap-[var(--space-xs)] text-sm font-medium text-gui-1 hover:underline"
                >
                  <DownloadIcon aria-hidden="true" className="size-4" />
                  Exportar
                </button>
              }
            />
            <DropdownMenuContent align="end" className="min-w-52">
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => download(toCsv(rows), "cedears.csv", "text/csv")}>
                  <DownloadIcon data-icon="inline-start" />
                  Descargar CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => copy(toCsv(rows), "CSV")}>
                  <CopyIcon data-icon="inline-start" />
                  Copiar CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => download(toMarkdown(rows), "cedears.md", "text/markdown")}
                >
                  <DownloadIcon data-icon="inline-start" />
                  Descargar Markdown
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => copy(toMarkdown(rows), "Markdown")}>
                  <CopyIcon data-icon="inline-start" />
                  Copiar Markdown
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div
        role="group"
        aria-label="Vistas del listado"
        className="-mx-[var(--space-l)] flex gap-[var(--space-s)] overflow-x-auto px-[var(--space-l)] py-px [scrollbar-width:none]"
      >
        {views.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={view === item.id}
            onClick={() => changeView(item.id)}
            className={cn(
              "min-h-11 shrink-0 rounded-[var(--radius-m)] px-[var(--space-l)] text-sm font-medium transition-colors duration-[var(--motion-duration)] ease-[var(--motion-easing)]",
              view === item.id
                ? "bg-foreground text-background"
                : "ring-1 ring-border ring-inset hover:bg-muted",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtersOpen ? (
        <div role="group" aria-label="Filtros" className="grid grid-cols-2 gap-[var(--space-s)] md:max-w-lg">
          <Select value={market} onValueChange={(value) => setMarket(value ?? ALL)}>
            <SelectTrigger className="min-h-11 w-full bg-muted" aria-label="Filtrar por mercado">
              <SelectValue>
                {(value: string) => (value === ALL ? "Todos los mercados" : value)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Todos los mercados</SelectItem>
                {markets.map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select value={tag} onValueChange={(value) => setTag(value ?? ALL)}>
            <SelectTrigger className="min-h-11 w-full bg-muted" aria-label="Filtrar por categoría">
              <SelectValue>
                {(value: string) => (value === ALL ? "Todas las categorías" : value)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={ALL}>Todas las categorías</SelectItem>
                {tags.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {VIEW_NOTES[view] ? <p className="text-sm text-muted-foreground">{VIEW_NOTES[view]}</p> : null}

      <p aria-live="polite" className="sr-only">
        {waiting ? "Cargando" : `${total} CEDEARs`}
      </p>

      {waiting && failed ? (
        <div className="flex flex-col items-start gap-[var(--space-m)] rounded-[var(--radius-l)] bg-muted p-[var(--space-xl)]">
          <p>No pudimos cargar el listado completo.</p>
          <Button type="button" onClick={load}>
            Reintentar
          </Button>
        </div>
      ) : rows.length === 0 && !waiting ? (
        <div className="flex flex-col items-start gap-[var(--space-m)] rounded-[var(--radius-l)] bg-muted p-[var(--space-xl)]">
          <p>{hasFilters ? "Ningún CEDEAR cumple con esos filtros." : "No hay CEDEARs para mostrar en esta vista."}</p>
          {hasFilters ? (
            <Button
              type="button"
              onClick={() => {
                setMarket(ALL)
                setTag(ALL)
              }}
            >
              Quitar filtros
            </Button>
          ) : null}
        </div>
      ) : (
        <table
          className={cn("listing-table", waiting && "opacity-50")}
          aria-busy={waiting || undefined}
        >
          <thead>
            <tr>
              <th scope="col" className="listing-name">CEDEAR</th>
              <th scope="col">Precio</th>
              <th scope="col" className="max-sm:hidden">Hoy</th>
              <th scope="col" className="max-lg:hidden">Acción</th>
              <th scope="col" className="max-md:hidden">Ratio</th>
              <th scope="col" className="max-md:hidden">CCL implícito</th>
              <th scope="col" className="max-md:hidden">Vs. referencia</th>
              <th scope="col" className={showYield ? "" : "max-lg:hidden"}>
                {showYield ? "Rinde" : "Operado (M)"}
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((c) => {
              const implied = impliedCcl(c)
              const gap = gapVsReference(implied, reference)
              const pinned = pins.includes(c.Cedears)
              const name = shortCedearName(c)
              return (
                <tr key={c.Cedears}>
                  <th scope="row" className="listing-name">
                    <span className="flex items-center gap-[var(--space-m)]">
                      <TickerLogo ticker={c.TickerOriginal} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <Link
                          href={`/cedear/${c.Cedears}`}
                          onClick={() => trackSelectTicker({ ticker: c.Cedears })}
                          className="listing-link truncate font-medium"
                          title={c.Name}
                        >
                          {name}
                        </Link>
                        <span className="text-xs font-normal text-muted-foreground">{c.Cedears}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => togglePin(c.Cedears)}
                        aria-pressed={pinned}
                        aria-label={pinned ? `Dejar de fijar ${name}` : `Fijar ${name} arriba`}
                        className={cn(
                          "listing-pin relative z-10 inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-s)] hover:bg-border/60 max-md:hidden",
                          pinned ? "text-foreground" : "text-muted-foreground",
                        )}
                        data-pinned={pinned || undefined}
                      >
                        {pinned ? <PinOffIcon className="size-4" /> : <PinIcon className="size-4" />}
                      </button>
                    </span>
                  </th>
                  <td className="font-medium">
                    {formatArs(c.price)}
                    <span className="block text-sm leading-5 font-normal sm:hidden">
                      <PriceChange value={c.pctChange} />
                    </span>
                  </td>
                  <td className="max-sm:hidden">
                    <PriceChange value={c.pctChange} />
                  </td>
                  <td className="max-lg:hidden">{formatUnderlyingPrice(c)}</td>
                  <td className="max-md:hidden">{formatRatio(c.Ratio)}</td>
                  <td className="max-md:hidden">{gap === null ? "—" : formatRate(implied)}</td>
                  <td className="max-md:hidden">{formatGap(gap)}</td>
                  <td className={showYield ? "" : "max-lg:hidden"}>
                    {showYield
                      ? `${yieldFormatter.format(yields[c.Cedears])}%`
                      : formatMillions(tradedValueArs(c))}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      <div className="flex flex-wrap items-center justify-between gap-[var(--space-l)]">
        <p className="max-w-xl text-sm text-pretty text-muted-foreground">
          “Vs. referencia” compara el dólar que pagás en cada CEDEAR con la mediana de los más
          operados. Un valor positivo significa que pagás de más.
        </p>
        {total > visible.length ? (
          <button
            type="button"
            onClick={() => {
              load()
              setLimit(Infinity)
            }}
            className="inline-flex min-h-11 items-center rounded-[var(--radius-m)] px-[var(--space-l)] text-sm font-semibold ring-1 ring-foreground ring-inset hover:bg-muted"
          >
            Ver los {total}
          </button>
        ) : null}
      </div>
    </section>
  )
}
