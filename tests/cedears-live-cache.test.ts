import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  cacheCedearsLivePayload,
  type CedearsLivePayload,
} from "../lib/cedears-live-cache.ts"
import type { Cedear } from "../lib/cedears.ts"

const row = {
  Cedears: "PETR3",
  Name: "Petrobras",
  Market: "B3",
  Ratio: "1",
  TickerOriginal: "PETR3",
  yahooSymbol: "PETR3.SA",
  underlyingCurrency: "BRL",
  tags: [],
  price: 100,
  pctChange: 1,
  volume: 10,
  usPrice: 30,
  priceMep: null,
  priceCcl: null,
} satisfies Cedear

const ok = (usPrice: number | null = 30): CedearsLivePayload => ({
  cedears: [{ ...row, usPrice }],
  livePricesFetchedAtIso: "2026-03-21T12:00:00.000Z",
  yahooUnderlyingIncomplete: false,
})

const incomplete: CedearsLivePayload = {
  cedears: [{ ...row, usPrice: null }],
  livePricesFetchedAtIso: "2026-03-21T12:00:00.000Z",
  yahooUnderlyingIncomplete: true,
}

function sequence(results: CedearsLivePayload[]) {
  let calls = 0
  const load = async () => {
    const next = results[Math.min(calls++, results.length - 1)]
    return next
  }
  return { load, calls: () => calls }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe("cacheCedearsLivePayload", () => {
  it("does not cache an incomplete Yahoo fill, so the next request retries", async () => {
    const source = sequence([incomplete, ok(31)])
    const get = cacheCedearsLivePayload(source.load, [`t-${Math.random()}`], 86400)

    assert.equal((await get()).yahooUnderlyingIncomplete, true)
    assert.equal((await get()).cedears[0]?.usPrice, 31)
    assert.equal(source.calls(), 2)
  })

  it("keeps the good entry when a later refresh is Yahoo-incomplete", async () => {
    const source = sequence([ok(30), incomplete, incomplete])
    const get = cacheCedearsLivePayload(source.load, [`t-${Math.random()}`], 0.01)

    assert.equal((await get()).cedears[0]?.usPrice, 30)
    await sleep(30)
    await get()
    await sleep(5)
    assert.equal(
      (await get()).cedears[0]?.usPrice,
      30,
      "good underlying price survives a failed Yahoo refresh",
    )
  })

  it("caches a successful recovery after Yahoo returns", async () => {
    const source = sequence([incomplete, ok(33)])
    const get = cacheCedearsLivePayload(source.load, [`t-${Math.random()}`], 86400)

    assert.equal((await get()).cedears[0]?.usPrice, null)
    const recovered = await get()
    assert.equal(recovered.cedears[0]?.usPrice, 33)
    assert.equal(recovered.yahooUnderlyingIncomplete, false)

    const cachedAgain = await get()
    assert.equal(cachedAgain.cedears[0]?.usPrice, 33)
    assert.equal(source.calls(), 2)
  })

  it("does not let a partial incomplete refresh replace a good snapshot", async () => {
    const partial: CedearsLivePayload = {
      cedears: [
        { ...row, Cedears: "PETR3", usPrice: 31 },
        { ...row, Cedears: "VALE3", usPrice: null },
      ],
      livePricesFetchedAtIso: "2026-03-21T12:00:00.000Z",
      yahooUnderlyingIncomplete: true,
    }
    const full = ok(30)
    full.cedears = [
      { ...row, Cedears: "PETR3", usPrice: 30 },
      { ...row, Cedears: "VALE3", usPrice: 60 },
    ]

    const source = sequence([full, partial, partial])
    const get = cacheCedearsLivePayload(source.load, [`t-${Math.random()}`], 0.01)

    assert.equal((await get()).cedears[1]?.usPrice, 60)
    await sleep(30)
    await get()
    await sleep(5)
    const kept = await get()
    assert.equal(kept.cedears[1]?.usPrice, 60)
    assert.equal(kept.yahooUnderlyingIncomplete, false)
  })
})
