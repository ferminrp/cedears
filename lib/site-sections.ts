import { CATEGORIAS_NAV_MATCH, matchesAnyNavHref } from "@/lib/site-nav-active"

export type SitePage = {
  href: string
  label: string
  hint: string
  match?: readonly string[]
}

export type SiteSection = {
  label: string
  href: string
  pages: readonly SitePage[]
  /** Paths that belong to the section but aren't in its menu. */
  extraMatch?: readonly string[]
}

/** The five questions the site answers. Page URLs predate this grouping and stay put. */
export const SITE_SECTIONS: readonly SiteSection[] = [
  {
    label: "Mercado",
    href: "/",
    extraMatch: ["/cedear"],
    pages: [
      { href: "/", label: "Listado", hint: "Precios de hoy y si están a precio justo" },
      { href: "/ratios", label: "Ratios", hint: "Cuántos CEDEARs equivalen a una acción" },
      { href: "/nuevos-cedears", label: "Nuevos", hint: "Últimos CEDEARs listados en BYMA" },
    ],
  },
  {
    label: "Explorar",
    href: "/categorias",
    pages: [
      {
        href: "/categorias",
        label: "Categorías",
        hint: "CEDEARs agrupados por tema",
        match: CATEGORIAS_NAV_MATCH,
      },
    ],
  },
  {
    label: "Calendario",
    href: "/earnings",
    pages: [
      { href: "/earnings", label: "Resultados", hint: "Cuándo presenta cada empresa" },
      { href: "/dividendos", label: "Dividendos", hint: "Quién paga, cuánto y cuándo" },
    ],
  },
  {
    label: "Dólar",
    href: "/dolar-mep",
    pages: [
      { href: "/dolar-mep", label: "Dólar MEP", hint: "El MEP que se paga en cada CEDEAR" },
      { href: "/dolar-cable", label: "Dólar cable", hint: "El CCL que se paga en cada CEDEAR" },
    ],
  },
  {
    label: "Aprender",
    href: "/como-comprar-cedears",
    pages: [
      { href: "/como-comprar-cedears", label: "Cómo comprar", hint: "Guía para tu primera operación" },
      { href: "/alycs", label: "Comisiones", hint: "Cuánto cobra cada broker" },
      { href: "/mcp", label: "Datos y MCP", hint: "Para agentes de IA, CSV y Markdown" },
    ],
  },
]

export const PORTFOLIO_SECTION: SiteSection = {
  label: "Mi cartera",
  href: "/portfolio",
  pages: [
    { href: "/portfolio", label: "Mi cartera", hint: "Cuánto vale y cómo está repartida" },
    { href: "/herramientas/rebalanceo", label: "Rebalanceo", hint: "Qué comprar y vender para volver a tu objetivo" },
    { href: "/herramientas/dca", label: "Compra periódica", hint: "Cuántos CEDEARs comprar con un monto por mes" },
  ],
  extraMatch: ["/herramientas"],
}

const ALL_SECTIONS = [...SITE_SECTIONS, PORTFOLIO_SECTION]

export function sectionMatches(section: SiteSection): string[] {
  return [
    ...section.pages.flatMap((page) => page.match ?? [page.href]),
    ...(section.extraMatch ?? []),
  ]
}

export function findSiteSection(pathname: string): SiteSection | null {
  return ALL_SECTIONS.find((s) => matchesAnyNavHref(pathname, sectionMatches(s))) ?? null
}
