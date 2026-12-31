import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { rankBySearch } from "../lib/cedear-search.ts"

const items = [
  { ticker: "FCX", name: "Freeport Mcmoran", tags: ["Minería & Metales"] },
  { ticker: "GOOGL", name: "Alphabet Inc.", tags: ["Tech"] },
  { ticker: "ITUB", name: "Itaú Unibanco Holding S.A.", tags: ["Bancos"] },
  { ticker: "MELI", name: "Mercadolibre Inc.", tags: ["Tech"] },
  { ticker: "META", name: "Meta Platforms Inc", tags: ["Tech"] },
  { ticker: "XOM", name: "Exxon Mobil Corporation", tags: ["Petróleo & Gas"] },
  { ticker: "BA.C", name: "Bank Of America Corporation", tags: ["Bancos"] },
  { ticker: "MCD", name: "Mcdonald'S Corp." },
]
const search = (q: string) => rankBySearch(items, q, (i) => i).map((i) => i.ticker)

describe("cedear search", () => {
  it("finds everyday names", () => {
    assert.deepEqual(search("google"), ["GOOGL"])
    assert.deepEqual(search("Facebook"), ["META"])
  })
  it("ignores spaces, accents and punctuation", () => {
    assert.deepEqual(search("mercado libre"), ["MELI"])
    assert.deepEqual(search("itau"), ["ITUB"])
    assert.deepEqual(search("mcdonalds"), ["MCD"])
    assert.deepEqual(search("bac"), ["BA.C"])
  })
  it("finds categories by whole word", () => {
    assert.deepEqual(search("petroleo"), ["XOM"])
    assert.deepEqual(search("banco"), ["ITUB", "BA.C"])
    assert.deepEqual(search("meta"), ["META"])
  })
  it("returns everything for blank and nothing for noise", () => {
    assert.equal(search("  ").length, items.length)
    assert.deepEqual(search("&&"), [])
    assert.deepEqual(search("zzzz"), [])
  })
})
