import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, it } from "node:test"

describe("categoria page hero date wiring", () => {
  it("uses categoryHeroPricesUpdatedLabel with live fetch time, not new Date()", () => {
    const src = readFileSync(
      new URL("../app/(site)/categoria/[label]/page.tsx", import.meta.url),
      "utf8",
    )
    assert.match(src, /categoryHeroPricesUpdatedLabel/)
    assert.match(src, /tryGetCedearsLivePricesFetchedAt|getCedearsLivePricesFetchedAt/)
    assert.equal(
      /formatRatiosDataDate\(\s*new Date\(\)\s*\)/.test(src),
      false,
      "hero must not format new Date() directly (regression from #84)",
    )
  })
})
