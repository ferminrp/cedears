"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { SearchIcon } from "lucide-react"

import {
  SEARCH_TICKER_DEBOUNCE_MS,
  SEARCH_TICKER_MIN_QUERY_LEN,
  trackSearchTicker,
  trackSelectTicker,
} from "@/lib/analytics"
import { shortCedearName } from "@/lib/cedear-names"
import { cedearSearchFields, normalizeSearchText, rankBySearch } from "@/lib/cedear-search"
import { getUniqueTagSlugs } from "@/lib/cedear-tags"
import { formatArs, type Cedear } from "@/lib/cedears"
import { compareCedearsByTradedValueDesc } from "@/lib/home-page"
import { readRecentCedears } from "@/lib/recent-cedears"
import { useLiveCedears } from "@/lib/use-live-cedears"
import { cn } from "@/lib/utils"
import { PriceChange } from "@/components/price-change"
import { TickerLogo } from "@/components/ticker-logo"

const MAX_RESULTS = 6
const MAX_CATEGORIES = 2

type Option =
  | { kind: "cedear"; href: string; cedear: Cedear }
  | { kind: "category"; href: string; label: string }

function findCategories(cedears: Cedear[], query: string): Option[] {
  const q = normalizeSearchText(query)
  if (q.length < 3) return []
  return getUniqueTagSlugs(cedears)
    .filter(({ tag }) =>
      normalizeSearchText(tag)
        .split(" ")
        .some((word) => word.startsWith(q)),
    )
    .slice(0, MAX_CATEGORIES)
    .map(({ tag, slug }) => ({ kind: "category", href: `/categoria/${slug}`, label: tag }))
}

/** Search with suggestions: type a company, ticker or theme and go straight to it. */
export function SiteSearch({
  size = "compact",
  autoFocus = false,
  className,
  onNavigate,
}: {
  size?: "compact" | "hero"
  autoFocus?: boolean
  className?: string
  onNavigate?: () => void
}) {
  const router = useRouter()
  const { cedears, failed, load } = useLiveCedears()
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [recent, setRecent] = useState<string[]>([])
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const id = useId()
  const trimmed = query.trim()

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus()
  }, [autoFocus])

  useEffect(() => {
    if (trimmed.length < SEARCH_TICKER_MIN_QUERY_LEN) return
    const timer = window.setTimeout(
      () => trackSearchTicker({ query: trimmed }),
      SEARCH_TICKER_DEBOUNCE_MS,
    )
    return () => window.clearTimeout(timer)
  }, [trimmed])

  // Most traded first, so ties ("banco") lead with what people look for.
  const byTraded = useMemo(
    () => (cedears ? [...cedears].sort(compareCedearsByTradedValueDesc) : []),
    [cedears],
  )

  const options = useMemo<Option[]>(() => {
    const toOption = (cedear: Cedear): Option => ({
      kind: "cedear",
      href: `/cedear/${cedear.Cedears}`,
      cedear,
    })
    if (trimmed === "") {
      return recent.flatMap((ticker) => {
        const cedear = byTraded.find((c) => c.Cedears === ticker)
        return cedear ? [toOption(cedear)] : []
      })
    }
    return [
      ...rankBySearch(byTraded, trimmed, cedearSearchFields).slice(0, MAX_RESULTS).map(toOption),
      ...findCategories(byTraded, trimmed),
    ]
  }, [byTraded, recent, trimmed])

  const showPanel = open && (trimmed !== "" || options.length > 0)
  const activeIndex = active < options.length ? active : -1

  function select(option: Option) {
    if (option.kind === "cedear") trackSelectTicker({ ticker: option.cedear.Cedears })
    setOpen(false)
    setQuery("")
    onNavigate?.()
  }

  return (
    <div
      ref={rootRef}
      className={cn("relative", className)}
      onBlur={(event) => {
        if (event.relatedTarget instanceof Node && rootRef.current?.contains(event.relatedTarget)) return
        setOpen(false)
      }}
    >
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          const option = options[activeIndex === -1 ? 0 : activeIndex]
          if (!option || (trimmed === "" && activeIndex === -1)) return
          select(option)
          inputRef.current?.blur()
          router.push(option.href)
        }}
      >
        <SearchIcon
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground",
            size === "hero" ? "left-5 size-5" : "left-3.5 size-4",
          )}
        />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Buscar CEDEARs"
          aria-expanded={showPanel}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? `${id}-${activeIndex}` : undefined}
          placeholder={size === "hero" ? "Empresa, ticker o tema" : "Buscar CEDEAR"}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          value={query}
          onFocus={() => {
            load()
            setRecent(readRecentCedears())
            setOpen(true)
          }}
          onChange={(event) => {
            load()
            setQuery(event.target.value)
            setActive(-1)
            setOpen(true)
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false)
              setActive(-1)
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              if (options.length === 0) return
              event.preventDefault()
              setOpen(true)
              const step = event.key === "ArrowDown" ? 1 : -1
              const from = activeIndex === -1 && step === -1 ? 0 : activeIndex
              setActive((from + step + options.length) % options.length)
            }
          }}
          className={cn(
            "w-full min-w-0 text-foreground placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden",
            size === "hero"
              ? "h-15 rounded-[var(--radius-l)] bg-background pr-5 pl-13 text-[18px] shadow-[inset_0_0_0_2px_var(--foreground)]"
              : "h-11 rounded-[var(--radius-m)] bg-muted pr-3 pl-10 text-sm",
          )}
        />
      </form>

      <div
        id={`${id}-list`}
        role="listbox"
        aria-label="Sugerencias"
        hidden={!showPanel}
        // Keep focus in the field while a suggestion is pressed.
        onMouseDown={(event) => event.preventDefault()}
        className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-[var(--radius-l)] bg-popover p-1.5 text-popover-foreground shadow-[var(--shadow-m)] ring-1 ring-border"
      >
        {trimmed === "" && options.length > 0 ? (
          <p className="px-3 pt-1.5 pb-1 text-xs text-muted-foreground">Vistos hace poco</p>
        ) : null}
        {options.map((option, index) => (
          <Link
            key={option.href}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            tabIndex={-1}
            href={option.href}
            onClick={() => select(option)}
            onMouseMove={() => setActive(index)}
            className={cn(
              "flex min-h-12 items-center gap-3 rounded-[var(--radius-m)] px-3 py-1.5",
              index === activeIndex && "bg-muted",
            )}
          >
            {option.kind === "cedear" ? (
              <>
                <TickerLogo ticker={option.cedear.TickerOriginal} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{shortCedearName(option.cedear)}</span>
                  <span className="text-xs text-muted-foreground">{option.cedear.Cedears}</span>
                </span>
                {option.cedear.price === null ? (
                  <span className="text-xs text-muted-foreground">Sin cotización</span>
                ) : (
                  <span className="flex shrink-0 flex-col items-end tabular-nums">
                    <span className="font-medium">{formatArs(option.cedear.price)}</span>
                    <PriceChange value={option.cedear.pctChange} className="text-xs" />
                  </span>
                )}
              </>
            ) : (
              <span className="font-medium">
                {option.label} <span className="font-normal text-muted-foreground">Ver categoría</span>
              </span>
            )}
          </Link>
        ))}
        {trimmed !== "" && options.length === 0 ? (
          <p className="px-3 py-3 text-sm text-muted-foreground" role="status">
            {cedears
              ? `No hay ningún CEDEAR para “${trimmed}”. Probá con el ticker o el nombre de la empresa.`
              : failed
                ? "No pudimos cargar los CEDEARs. Volvé a intentar en un rato."
                : "Buscando…"}
          </p>
        ) : null}
      </div>
    </div>
  )
}
