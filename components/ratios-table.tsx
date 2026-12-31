"use client"

import { useLayoutEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  SearchIcon,
} from "lucide-react"
import { type Cedear, formatArs, formatRatio, parseRatio } from "@/lib/cedears"
import { filterRatiosCedears } from "@/lib/ratios"
import { logoUrl } from "@/lib/logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const numericCellClassName = "text-right font-mono tabular-nums text-sm"

/** Sticky `<th>`; offset comes from `--ratios-sticky-search-height` on the table root. */
const stickyHeadClassName =
  "bg-background max-md:sticky max-md:top-[var(--ratios-sticky-search-height,0px)] max-md:z-[5] md:sticky md:top-0 md:z-[5]"

type SortKey = "ticker" | "name" | "underlying" | "ratio" | "price"
type SortDir = "asc" | "desc"

function ariaSortValue(
  activeKey: SortKey,
  key: SortKey,
  direction: SortDir,
): "ascending" | "descending" | "none" {
  if (activeKey !== key) return "none"
  return direction === "asc" ? "ascending" : "descending"
}

function SortButton({
  label,
  active,
  direction,
  onClick,
}: {
  label: string
  active: boolean
  direction: SortDir
  onClick: () => void
}) {
  const Icon = !active
    ? ArrowUpDownIcon
    : direction === "asc"
      ? ArrowUpIcon
      : ArrowDownIcon

  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 w-full items-center gap-1 font-medium hover:text-foreground"
    >
      {label}
      <Icon className="size-3.5 shrink-0 opacity-60" />
    </button>
  )
}

function compareNullableNumber(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a - b
}

export function RatiosTable({ cedears }: { cedears: Cedear[] }) {
  const [query, setQuery] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("ticker")
  const [sortDir, setSortDir] = useState<SortDir>("asc")
  const rootRef = useRef<HTMLDivElement>(null)
  const searchStickyRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const searchEl = searchStickyRef.current
    const root = rootRef.current
    if (!searchEl || !root) return

    const syncStickyOffset = () => {
      root.style.setProperty(
        "--ratios-sticky-search-height",
        `${searchEl.getBoundingClientRect().height}px`,
      )
    }

    syncStickyOffset()
    const observer = new ResizeObserver(syncStickyOffset)
    observer.observe(searchEl)
    window.addEventListener("resize", syncStickyOffset)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", syncStickyOffset)
    }
  }, [query, cedears.length])

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((dir) => (dir === "asc" ? "desc" : "asc"))
      return
    }
    setSortKey(key)
    setSortDir(key === "price" || key === "ratio" ? "desc" : "asc")
  }

  const filtered = useMemo(
    () => filterRatiosCedears(cedears, query),
    [cedears, query],
  )

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let cmp = 0
      if (sortKey === "ticker") {
        cmp = a.Cedears.localeCompare(b.Cedears)
      } else if (sortKey === "name") {
        cmp = a.Name.localeCompare(b.Name)
      } else if (sortKey === "underlying") {
        cmp = a.TickerOriginal.localeCompare(b.TickerOriginal)
      } else if (sortKey === "ratio") {
        cmp = compareNullableNumber(parseRatio(a.Ratio), parseRatio(b.Ratio))
      } else if (sortKey === "price") {
        cmp = compareNullableNumber(a.price, b.price)
      }
      return sortDir === "asc" ? cmp : -cmp
    })
  }, [filtered, sortKey, sortDir])

  const resultsLabel =
    filtered.length === 1 ? "1 resultado" : `${filtered.length} resultados`

  return (
    <div
      ref={rootRef}
      data-ratios-table-root
      className="flex min-w-0 flex-col gap-3"
    >
      <div
        ref={searchStickyRef}
        id="ratios-search-sticky"
        className="sticky top-0 z-10 -mx-[var(--space-l)] border-b border-border bg-background px-[var(--space-l)] py-3 md:static md:mx-0 md:border-0 md:px-0 md:py-0"
      >
        <label htmlFor="ratios-search" className="sr-only">
          Buscar CEDEAR
        </label>
        <div className="relative">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="ratios-search"
            type="search"
            role="searchbox"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ticker, empresa o subyacente"
            className="pl-9"
            autoComplete="off"
          />
        </div>
        <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
          {resultsLabel}
        </p>
      </div>

      {sorted.length === 0 ? (
        <Empty className="rounded-[var(--radius-m)] border border-border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchIcon />
            </EmptyMedia>
            <EmptyTitle>Sin resultados</EmptyTitle>
            <EmptyDescription>
              {query.trim()
                ? `No encontramos “${query.trim()}”.`
                : "No hay CEDEARs para mostrar."}
            </EmptyDescription>
          </EmptyHeader>
          {query.trim() ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => setQuery("")}
            >
              Limpiar búsqueda
            </Button>
          ) : null}
        </Empty>
      ) : (
        <div
          data-ratios-table-wrap
          className="box-border w-full max-w-full min-w-0 rounded-[var(--radius-m)] border border-border md:overflow-x-auto"
        >
          <Table
            scrollContainer={false}
            data-ratios-table
            className="w-full max-w-full table-fixed md:min-w-[36rem] md:table-auto"
          >
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead
                  className={`w-[46%] md:w-auto md:min-w-[5.5rem] ${stickyHeadClassName}`}
                  aria-sort={ariaSortValue(sortKey, "ticker", sortDir)}
                >
                  <SortButton
                    label="Ticker"
                    active={sortKey === "ticker"}
                    direction={sortDir}
                    onClick={() => toggleSort("ticker")}
                  />
                </TableHead>
                <TableHead
                  className={`hidden min-w-[5rem] md:table-cell ${stickyHeadClassName}`}
                  aria-sort={ariaSortValue(sortKey, "name", sortDir)}
                >
                  <SortButton
                    label="Empresa"
                    active={sortKey === "name"}
                    direction={sortDir}
                    onClick={() => toggleSort("name")}
                  />
                </TableHead>
                <TableHead
                  className={`hidden min-w-[4rem] md:table-cell ${stickyHeadClassName}`}
                  aria-sort={ariaSortValue(sortKey, "underlying", sortDir)}
                >
                  <SortButton
                    label="Subyacente"
                    active={sortKey === "underlying"}
                    direction={sortDir}
                    onClick={() => toggleSort("underlying")}
                  />
                </TableHead>
                <TableHead
                  className={`w-[27%] text-right md:w-auto md:min-w-[3.5rem] ${stickyHeadClassName}`}
                  aria-sort={ariaSortValue(sortKey, "ratio", sortDir)}
                >
                  <span className="flex justify-end">
                    <SortButton
                      label="Ratio"
                      active={sortKey === "ratio"}
                      direction={sortDir}
                      onClick={() => toggleSort("ratio")}
                    />
                  </span>
                </TableHead>
                <TableHead
                  className={`w-[27%] text-right md:w-auto md:min-w-[4.5rem] ${stickyHeadClassName}`}
                  aria-sort={ariaSortValue(sortKey, "price", sortDir)}
                >
                  <span className="flex justify-end">
                    <SortButton
                      label="Precio"
                      active={sortKey === "price"}
                      direction={sortDir}
                      onClick={() => toggleSort("price")}
                    />
                  </span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((c) => (
                <TableRow key={c.Cedears} className="hover:bg-muted/50">
                  <TableCell className="whitespace-normal p-0">
                    <Link
                      href={`/cedear/${c.Cedears}`}
                      className="flex min-h-11 max-w-full items-center gap-1.5 px-[var(--space-s)] py-2 font-mono text-sm font-medium underline-offset-4 hover:underline md:px-[var(--space-m)]"
                    >
                      <img
                        src={logoUrl(c.TickerOriginal)}
                        alt=""
                        width={16}
                        height={16}
                        className="size-4 shrink-0 rounded-sm bg-muted object-contain"
                        loading="lazy"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{c.Cedears}</span>
                        {/* One line on phones: a 1-vs-2-line wrap depended on the exact
                            glyph widths, so rows grew when Timeless replaced the fallback. */}
                        <span className="block truncate font-sans text-xs leading-snug font-normal text-muted-foreground md:hidden" title={c.Name}>
                          {c.Name}
                        </span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className="hidden max-w-52 truncate text-sm text-muted-foreground md:table-cell">
                    {c.Name}
                  </TableCell>
                  <TableCell className="hidden font-mono text-sm text-muted-foreground md:table-cell">
                    {c.TickerOriginal}
                  </TableCell>
                  <TableCell
                    className={`${numericCellClassName} px-[var(--space-xs)] md:px-[var(--space-s)]`}
                  >
                    {formatRatio(c.Ratio)}
                  </TableCell>
                  <TableCell
                    className={`${numericCellClassName} px-[var(--space-xs)] md:px-[var(--space-s)]`}
                  >
                    {formatArs(c.price)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
