import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { matchesAnyNavHref } from "@/lib/site-nav-active"
import {
  PORTFOLIO_SECTION,
  SITE_SECTIONS,
  findSiteSection,
  sectionMatches,
} from "@/lib/site-sections"

describe("site sections", () => {
  it("places every existing page in the section people look for it", () => {
    const expected: Record<string, string> = {
      "/": "Mercado",
      "/cedear/AAPL": "Mercado",
      "/ratios": "Mercado",
      "/nuevos-cedears": "Mercado",
      "/categorias": "Explorar",
      "/categoria/tecnologia": "Explorar",
      "/earnings": "Calendario",
      "/dividendos": "Calendario",
      "/dolar-mep": "Dólar",
      "/dolar-cable": "Dólar",
      "/como-comprar-cedears": "Aprender",
      "/alycs": "Aprender",
      "/mcp": "Aprender",
      "/portfolio": "Mi cartera",
      "/herramientas": "Mi cartera",
      "/herramientas/dca": "Mi cartera",
      "/herramientas/rebalanceo": "Mi cartera",
    }
    for (const [path, label] of Object.entries(expected)) {
      assert.equal(findSiteSection(path)?.label, label, path)
      const lit = [...SITE_SECTIONS, PORTFOLIO_SECTION].filter((s) =>
        matchesAnyNavHref(path, sectionMatches(s)),
      )
      assert.equal(lit.length, 1, `${path} lights one section`)
    }
  })
})
