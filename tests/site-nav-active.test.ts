import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  CATEGORIAS_NAV_MATCH,
  isNavLinkActive,
  matchesAnyNavHref,
} from "../lib/site-nav-active.ts"

describe("isNavLinkActive", () => {
  it("marks home only on exact /", () => {
    assert.equal(isNavLinkActive("/", "/"), true)
    assert.equal(isNavLinkActive("/cedear/AAPL", "/"), false)
  })

  it("marks Categorías on /categorias and /categoria/*", () => {
    assert.equal(
      isNavLinkActive("/categorias", "/categorias", CATEGORIAS_NAV_MATCH),
      true,
    )
    assert.equal(
      isNavLinkActive("/categoria/tecnologia", "/categorias", CATEGORIAS_NAV_MATCH),
      true,
    )
    assert.equal(
      isNavLinkActive("/categoria", "/categorias", CATEGORIAS_NAV_MATCH),
      true,
    )
  })

  it("does not treat /categorias as a /categoria child prefix false positive", () => {
    assert.equal(isNavLinkActive("/categorias", "/categoria"), false)
    assert.equal(
      isNavLinkActive("/categorias-extra", "/categorias", CATEGORIAS_NAV_MATCH),
      false,
    )
    assert.equal(
      isNavLinkActive("/cedear/AAPL", "/categorias", CATEGORIAS_NAV_MATCH),
      false,
    )
    assert.equal(
      isNavLinkActive("/ratios", "/categorias", CATEGORIAS_NAV_MATCH),
      false,
    )
  })

  it("keeps ordinary prefix matching for other sections", () => {
    assert.equal(isNavLinkActive("/herramientas", "/herramientas"), true)
    assert.equal(isNavLinkActive("/herramientas/extra", "/herramientas"), true)
    assert.equal(isNavLinkActive("/dividendos", "/herramientas"), false)
  })
})

describe("matchesAnyNavHref", () => {
  it("lights Más when pathname is under /categoria", () => {
    const moreMatch = [
      "/nuevos-cedears",
      "/categorias",
      "/categoria",
      "/earnings",
      "/dividendos",
      "/alycs",
      "/mcp",
    ] as const
    assert.equal(matchesAnyNavHref("/categoria/tecnologia", moreMatch), true)
    assert.equal(matchesAnyNavHref("/portfolio", moreMatch), false)
  })
})
