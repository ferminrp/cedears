import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, it } from "node:test"

describe("CedearFaqs summary touch target", () => {
  it("reserves min-h-[52px] on the summary row", () => {
    const src = readFileSync(
      new URL("../components/cedear-faqs.tsx", import.meta.url),
      "utf8",
    )
    assert.match(src, /<summary[^>]*min-h-\[52px\]/)
  })
})
