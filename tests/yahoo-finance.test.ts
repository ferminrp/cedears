import assert from "node:assert/strict"
import { afterEach, describe, it } from "node:test"
import { createYahooClient } from "../lib/yahoo-finance.ts"

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

describe("createYahooClient", () => {
  it("never shares a jar, and reuses only a session that worked", async () => {
    let crumbs = 0
    globalThis.fetch = (async (input: string | URL) => {
      const url = String(input)
      if (url.includes("getcrumb")) {
        crumbs++
        return new Response("crumb-1")
      }
      if (url.includes("/v7/finance/quote")) {
        assert.match(url, /crumb=crumb-1/)
        return Response.json({ quoteResponse: { result: [], error: null } })
      }
      return new Response("", {
        headers: { "set-cookie": "A3=x; Domain=.yahoo.com; Path=/; Max-Age=9999" },
      })
    }) as typeof fetch

    const [a, b] = [createYahooClient(), createYahooClient()]
    assert.notEqual(a._opts.cookieJar, b._opts.cookieJar)
    await Promise.all([a.quote(["AAPL"]), b.quote(["KO"])])
    assert.equal(crumbs, 2, "clients that start together get their own session")

    await createYahooClient().quote(["MSFT"])
    assert.equal(crumbs, 2, "a later client reuses the finished session")
  })
})
