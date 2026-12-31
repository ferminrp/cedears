"use client"

import { useEffect, useState } from "react"
import Link, { useLinkStatus } from "next/link"
import { usePathname } from "next/navigation"
import {
  ChartLineIcon,
  ChartPieIcon,
  ChevronRightIcon,
  DollarSignIcon,
  EllipsisIcon,
  LayoutGridIcon,
  SearchIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { isNavLinkActive, matchesAnyNavHref } from "@/lib/site-nav-active"
import {
  PORTFOLIO_SECTION,
  SITE_SECTIONS,
  findSiteSection,
  sectionMatches,
  type SitePage,
  type SiteSection,
} from "@/lib/site-sections"
import { SiteSearch } from "@/components/site-search"
import { useNavPending } from "@/components/nav-pending"
import { useInstall } from "@/components/pwa/install-provider"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

/** Mobile tab bar (< md). `match` lists every path that lights the tab up. */
const tabs: readonly {
  href: string
  label: string
  icon: LucideIcon
  match: readonly string[]
}[] = [
  { href: "/", label: "Mercado", icon: ChartLineIcon, match: sectionMatches(section("Mercado")) },
  { href: "/categorias", label: "Explorar", icon: LayoutGridIcon, match: sectionMatches(section("Explorar")) },
  { href: "/portfolio", label: "Cartera", icon: ChartPieIcon, match: sectionMatches(PORTFOLIO_SECTION) },
  { href: "/dolar-mep", label: "Dólar", icon: DollarSignIcon, match: sectionMatches(section("Dólar")) },
]

function section(label: string): SiteSection {
  return SITE_SECTIONS.find((s) => s.label === label)!
}

/** Sections without a tab of their own live behind "Más". */
const moreSections = [section("Calendario"), section("Aprender")]
const moreMatch = moreSections.flatMap(sectionMatches)

function NavLinkLabel({ label }: { label: string }) {
  const { pending } = useLinkStatus()

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5",
        pending && "animate-pulse opacity-70",
      )}
      aria-busy={pending || undefined}
    >
      {label}
      {pending ? <span className="sr-only">Cargando</span> : null}
    </span>
  )
}

/** Shared pending bookkeeping for every nav link (desktop, tab bar, Más). */
function usePendingNav(href: string) {
  const pathname = usePathname() ?? "/"
  const { pendingHref, setPendingHref } = useNavPending()
  return {
    pathname,
    isPendingTarget: pendingHref === href,
    markPending: () => {
      if (href !== pathname) {
        setPendingHref(href)
      }
    },
  }
}

function SectionLink({ section }: { section: SiteSection }) {
  const { pathname, isPendingTarget, markPending } = usePendingNav(section.href)
  const isActive = matchesAnyNavHref(pathname, sectionMatches(section))

  return (
    <Link
      href={section.href}
      prefetch={true}
      aria-current={isActive ? (pathname === section.href ? "page" : "true") : undefined}
      aria-busy={isPendingTarget || undefined}
      onNavigate={markPending}
      className={cn(
        "relative inline-flex h-17 items-center text-sm font-medium transition-colors duration-[var(--motion-duration)] ease-[var(--motion-easing)] hover:text-foreground",
        isActive || isPendingTarget
          ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground"
          : "text-muted-foreground",
      )}
    >
      <NavLinkLabel label={section.label} />
    </Link>
  )
}

/** Pages of the current section. Skipped where the page itself is the way in. */
function SectionPages() {
  const pathname = usePathname() ?? "/"
  const current = findSiteSection(pathname)
  if (!current || current.pages.length < 2) return null
  if (pathname === "/" || pathname.startsWith("/cedear/")) return null

  return (
    <nav
      aria-label={current.label}
      className="-mx-[var(--space-l)] flex gap-[var(--space-s)] overflow-x-auto px-[var(--space-l)] [scrollbar-width:none]"
    >
      {current.pages.map((page) => (
        <SectionPageLink key={page.href} page={page} />
      ))}
    </nav>
  )
}

function SectionPageLink({ page }: { page: SitePage }) {
  const { pathname, isPendingTarget, markPending } = usePendingNav(page.href)
  const isActive = isNavLinkActive(pathname, page.href, page.match)

  return (
    <Link
      href={page.href}
      prefetch={true}
      aria-current={isActive ? "page" : undefined}
      aria-busy={isPendingTarget || undefined}
      onNavigate={markPending}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius-m)] px-[var(--space-l)] text-sm font-medium transition-colors duration-[var(--motion-duration)] ease-[var(--motion-easing)]",
        isActive || isPendingTarget
          ? "bg-foreground text-background"
          : "text-foreground ring-1 ring-border ring-inset hover:bg-muted",
      )}
    >
      <NavLinkLabel label={page.label} />
    </Link>
  )
}

const tabItemClassName =
  "bottom-tab flex min-h-12 min-w-0 flex-col items-center justify-center gap-[var(--space-xxs)] rounded-[var(--radius-m)] text-[length:var(--size-xs)] leading-[var(--line-xs)] transition-[color,opacity,transform] duration-[var(--motion-duration)] ease-[var(--motion-easing)]"

function TabLink({ tab }: { tab: (typeof tabs)[number] }) {
  const { pathname, isPendingTarget, markPending } = usePendingNav(tab.href)
  const isActive = matchesAnyNavHref(pathname, tab.match)
  const Icon = tab.icon
  const highlighted = isActive || isPendingTarget

  return (
    <Link
      href={tab.href}
      prefetch={true}
      aria-current={isActive ? "page" : undefined}
      aria-busy={isPendingTarget || undefined}
      onNavigate={markPending}
      className={cn(
        tabItemClassName,
        highlighted ? "font-semibold text-foreground" : "font-medium text-muted-foreground",
        isPendingTarget && "animate-pulse",
      )}
    >
      <Icon aria-hidden="true" className="size-[22px]" strokeWidth={highlighted ? 2.4 : 2} />
      <NavLinkLabel label={tab.label} />
    </Link>
  )
}

function MoreLink({
  href,
  label,
  hint,
  match,
  onNavigate,
}: {
  href: string
  label: string
  hint: string
  match?: readonly string[]
  onNavigate: () => void
}) {
  const { pathname, isPendingTarget, markPending } = usePendingNav(href)
  const isActive = isNavLinkActive(pathname, href, match)

  return (
    <Link
      href={href}
      prefetch={true}
      aria-current={isActive ? "page" : undefined}
      aria-busy={isPendingTarget || undefined}
      onNavigate={() => {
        markPending()
        onNavigate()
      }}
      className="more-row flex min-h-14 items-center gap-[var(--space-m)] px-[var(--space-l)] py-[var(--space-s)]"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span
          className={cn(
            "text-[length:var(--size-m)] leading-[var(--line-m)]",
            isActive ? "font-semibold" : "font-medium",
          )}
        >
          <NavLinkLabel label={label} />
        </span>
        <span className="text-[length:var(--size-s)] leading-[var(--line-s)] text-muted-foreground">
          {hint}
        </span>
      </span>
      <ChevronRightIcon aria-hidden="true" className="size-[18px] shrink-0 text-muted-foreground" />
    </Link>
  )
}

function MoreButtonRow({
  label,
  hint,
  onClick,
}: {
  label: string
  hint: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="more-row flex min-h-14 w-full items-center gap-[var(--space-m)] px-[var(--space-l)] py-[var(--space-s)] text-left"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[length:var(--size-m)] leading-[var(--line-m)] font-medium">{label}</span>
        <span className="text-[length:var(--size-s)] leading-[var(--line-s)] text-muted-foreground">
          {hint}
        </span>
      </span>
      <ChevronRightIcon aria-hidden="true" className="size-[18px] shrink-0 text-muted-foreground" />
    </button>
  )
}

function MobileTabBar() {
  const pathname = usePathname() ?? "/"
  const [moreOpen, setMoreOpen] = useState(false)
  const { pendingHref } = useNavPending()
  const install = useInstall()

  // Backstop: any navigation (incl. back/forward) closes the Más sheet.
  useEffect(() => {
    setMoreOpen(false)
  }, [pathname])

  const moreActive =
    moreOpen ||
    matchesAnyNavHref(pathname, moreMatch) ||
    (pendingHref !== null && matchesAnyNavHref(pendingHref, moreMatch))

  return (
    <>
      <nav aria-label="Secciones principales" className="bottom-tab-bar md:hidden print:hidden">
        {tabs.map((tab) => (
          <TabLink key={tab.href} tab={tab} />
        ))}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          className={cn(
            tabItemClassName,
            moreActive ? "font-semibold text-foreground" : "font-medium text-muted-foreground",
          )}
        >
          <EllipsisIcon aria-hidden="true" className="size-[22px]" strokeWidth={moreActive ? 2.8 : 2.4} />
          <span>Más</span>
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          side="bottom"
          className="pwa-sheet mx-auto max-h-[85dvh] max-w-lg gap-[var(--space-l)] overflow-y-auto rounded-t-[var(--radius-xl)]"
        >
          <SheetHeader>
            <SheetTitle className="text-[length:var(--size-l)] leading-[var(--line-l)] font-semibold">
              Más
            </SheetTitle>
          </SheetHeader>
          <nav aria-label="Más secciones" className="flex flex-col gap-[var(--space-l)]">
            {moreSections.map((group) => {
              const showInstall = group.label === "Aprender" && install.method !== null
              return (
                <section key={group.label} className="flex flex-col gap-[var(--space-xs)]">
                  <h2 className="text-[length:var(--size-s)] leading-[var(--line-s)] font-semibold text-muted-foreground">
                    {group.label}
                  </h2>
                  <div className="more-group overflow-hidden rounded-[var(--radius-l)] bg-muted">
                    {group.pages.map((item) => (
                      <MoreLink
                        key={item.href}
                        href={item.href}
                        label={item.label}
                        hint={item.hint}
                        match={item.match}
                        onNavigate={() => setMoreOpen(false)}
                      />
                    ))}
                    {showInstall ? (
                      <MoreButtonRow
                        label="Instalar la app"
                        hint="Acceso directo en tu pantalla de inicio"
                        onClick={() => {
                          setMoreOpen(false)
                          install.openInstall()
                        }}
                      />
                    ) : null}
                  </div>
                </section>
              )
            })}
          </nav>
        </SheetContent>
      </Sheet>
    </>
  )
}

export function SiteHeader() {
  const pathname = usePathname() ?? "/"
  const [searchOpen, setSearchOpen] = useState(false)
  const { isPendingTarget, markPending } = usePendingNav("/portfolio")
  const portfolioActive = matchesAnyNavHref(pathname, sectionMatches(PORTFOLIO_SECTION))
  // The home page opens with its own, larger search.
  const isHome = pathname === "/"

  useEffect(() => {
    setSearchOpen(false)
  }, [pathname])

  return (
    <header className="border-b border-border print:hidden">
      <div className="site-container flex h-15 items-center gap-[var(--space-xl)] md:h-17">
        <Link href="/" className="inline-flex min-h-11 items-center text-[21px] font-semibold tracking-[-0.02em]">
          cedears<span className="text-gui-1">.com</span>
        </Link>
        <nav aria-label="Secciones" className="hidden gap-[var(--space-xl)] md:flex">
          {SITE_SECTIONS.map((s) => (
            <SectionLink key={s.href} section={s} />
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-[var(--space-l)]">
          {isHome ? null : (
            <>
              <SiteSearch className="hidden w-64 lg:block" />
              <button
                type="button"
                aria-label={searchOpen ? "Cerrar búsqueda" : "Buscar CEDEAR"}
                aria-expanded={searchOpen}
                onClick={() => setSearchOpen((value) => !value)}
                className="-mr-3 inline-flex size-11 items-center justify-center rounded-[var(--radius-m)] md:mr-0 lg:hidden"
              >
                {searchOpen ? <XIcon className="size-5" /> : <SearchIcon className="size-5" />}
              </button>
            </>
          )}
          <Link
            href="/portfolio"
            prefetch={true}
            aria-current={portfolioActive ? "true" : undefined}
            aria-busy={isPendingTarget || undefined}
            onNavigate={markPending}
            className={cn(
              "hidden h-11 items-center rounded-[var(--radius-m)] px-[var(--space-l)] text-sm font-semibold transition-colors duration-[var(--motion-duration)] ease-[var(--motion-easing)] md:inline-flex",
              portfolioActive || isPendingTarget
                ? "bg-foreground text-background"
                : "ring-1 ring-foreground ring-inset hover:bg-muted",
            )}
          >
            Mi cartera
          </Link>
        </div>
      </div>
      {searchOpen && !isHome ? (
        <div className="site-container pb-[var(--space-m)] lg:hidden">
          <SiteSearch autoFocus onNavigate={() => setSearchOpen(false)} />
        </div>
      ) : null}
    </header>
  )
}

export { MobileTabBar, SectionPages }
