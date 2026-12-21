import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { readFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { shouldBypassCedearPriceIsr } from "../lib/cedear-price-isr.ts"

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..")

describe("shouldBypassCedearPriceIsr", () => {
  it("bypasses ISR when the underlying price is missing", () => {
    assert.equal(shouldBypassCedearPriceIsr({ usPrice: null }), true)
  })

  it("allows ISR when the underlying price is present", () => {
    assert.equal(shouldBypassCedearPriceIsr({ usPrice: 35.5 }), false)
  })

  it("cedear detail page opts out of ISR when underlying price is missing", () => {
    const src = readFileSync(
      join(repoRoot, "app/(site)/cedear/[ticker]/page.tsx"),
      "utf8",
    )
    assert.match(src, /shouldBypassCedearPriceIsr/)
    assert.match(src, /await connection\(\)/)
  })
})
