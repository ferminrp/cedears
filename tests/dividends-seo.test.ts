import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  DIVIDENDOS_FAQ,
  DIVIDENDOS_INTRO,
  DIVIDENDOS_META_DESCRIPTION,
  DIVIDENDOS_PAGE_H1,
  DIVIDENDOS_PAGE_TITLE,
  DIVIDENDOS_TABLE_H2,
} from "../lib/dividends-shared.ts"

describe("dividendos SEO copy", () => {
  it("keeps title short and anchored on the #1 query", () => {
    assert.ok(DIVIDENDOS_PAGE_TITLE.length <= 60)
    assert.match(DIVIDENDOS_PAGE_TITLE, /cedears que pagan dividendos/i)
    assert.match(DIVIDENDOS_PAGE_TITLE, /calendario/i)
    assert.match(DIVIDENDOS_PAGE_TITLE, /usd|dólar/i)
    assert.doesNotMatch(DIVIDENDOS_PAGE_TITLE, /actualizado/i)
  })

  it("keeps meta description in the CTR-friendly range for GSC intents", () => {
    assert.ok(DIVIDENDOS_META_DESCRIPTION.length >= 110)
    assert.ok(DIVIDENDOS_META_DESCRIPTION.length <= 165)
    assert.match(DIVIDENDOS_META_DESCRIPTION, /cedears que pagan dividendos/i)
    assert.match(DIVIDENDOS_META_DESCRIPTION, /calendario 2026/i)
    assert.match(DIVIDENDOS_META_DESCRIPTION, /mensual/i)
    assert.match(DIVIDENDOS_META_DESCRIPTION, /dólares/i)
  })

  it("uses H1 and table H2 aligned to ranking queries", () => {
    assert.equal(DIVIDENDOS_PAGE_H1, "CEDEARs que pagan dividendos")
    assert.equal(DIVIDENDOS_TABLE_H2, "Calendario de dividendos")
    assert.match(DIVIDENDOS_INTRO, /2026/)
    assert.match(DIVIDENDOS_INTRO, /mensual/i)
    assert.match(DIVIDENDOS_INTRO, /dólares/i)
  })

  it("covers FAQ topics for FAQPage rich results", () => {
    const blob = DIVIDENDOS_FAQ.map(
      (item) => `${item.question} ${item.answer}`,
    )
      .join("\n")
      .toLowerCase()
    assert.match(blob, /todos los meses|mensual/)
    assert.match(blob, /dólares/)
    assert.match(blob, /calendario/)
    assert.match(blob, /ex-dividendo/)
    assert.match(blob, /2026|2027/)
    assert.match(blob, /retenciones|impositivo/)
    assert.ok(DIVIDENDOS_FAQ.length >= 6)
    for (const item of DIVIDENDOS_FAQ) {
      assert.ok(item.answer.length > 40)
      assert.doesNotMatch(item.answer, /<\w+/)
    }
  })
})
