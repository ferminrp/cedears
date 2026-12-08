import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, it } from "node:test"

describe("site-nav Categorías active wiring", () => {
  it("passes CATEGORIAS_NAV_MATCH into the Categorías link active check", () => {
    const src = readFileSync(
      new URL("../components/site-nav.tsx", import.meta.url),
      "utf8",
    )
    assert.match(src, /CATEGORIAS_NAV_MATCH/)
    assert.match(src, /isNavLinkActive|from ["']@\/lib\/site-nav-active["']/)
  })
})
