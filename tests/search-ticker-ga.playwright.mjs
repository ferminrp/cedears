/**
 * Asserts home search fires one search_ticker for N keystrokes, with search_term.
 * Usage: VERIFY_BASE_URL=http://127.0.0.1:3010 node tests/search-ticker-ga.playwright.mjs
 */
import assert from "node:assert/strict"
import { chromium } from "playwright"

const baseUrl = process.env.VERIFY_BASE_URL || "http://127.0.0.1:3010"
const keyDelay = 550
const settleMs = 1200

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })

const collect = []
await page.route("**/*", async (route) => {
  const url = route.request().url()
  if (url.includes("/g/collect") || url.includes("google-analytics.com")) {
    try {
      const u = new URL(url)
      if (u.searchParams.get("en") === "search_ticker") {
        collect.push({
          search_term: u.searchParams.get("ep.search_term"),
          query_len: u.searchParams.get("epn.query_len"),
        })
      }
    } catch {
      // ignore
    }
  }
  await route.continue()
})

await page.addInitScript(() => {
  window.__searchTickerEvents = []
  window.dataLayer = window.dataLayer || []
  const push = window.dataLayer.push.bind(window.dataLayer)
  window.dataLayer.push = function (...items) {
    for (const item of items) {
      try {
        const arr =
          item && typeof item.length === "number" ? Array.from(item) : null
        if (arr && arr[0] === "event" && arr[1] === "search_ticker") {
          window.__searchTickerEvents.push(arr[2] ?? null)
        }
      } catch {
        // ignore
      }
    }
    return push(...items)
  }
  window.gtag = function () {
    window.dataLayer.push(arguments)
  }
})

await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60000 })
const box = page.getByRole("searchbox", { name: "Buscar CEDEARs" })
await box.click()
await page
  .waitForResponse((r) => r.url().includes("/components/cedears-list.tsx"), {
    timeout: 60000,
  })
  .catch(() => null)
await page.waitForTimeout(1200)
const live = page.waitForResponse(
  (r) => r.url().includes("/api/cedears-live") && r.ok(),
  { timeout: 60000 },
)
await box.click()
await box.fill("x")
await live
await page.waitForTimeout(400)
await box.fill("")
await page.waitForTimeout(200)

const typed = "aapl"
for (const ch of typed) {
  await page.keyboard.type(ch)
  await page.waitForTimeout(keyDelay)
}
await page.waitForTimeout(settleMs)

const events = await page.evaluate(() => window.__searchTickerEvents || [])
await browser.close()

assert.equal(
  events.length,
  1,
  `expected 1 search_ticker after ${typed.length} keystrokes, got ${events.length}: ${JSON.stringify(events)}`,
)
assert.equal(typeof events[0]?.search_term, "string")
assert.ok(events[0].search_term.length > 0, "search_term must be non-empty")
assert.equal(events[0].search_term, "aapl")
assert.equal(events[0].query_len, 4)

console.log(
  JSON.stringify(
    {
      ok: true,
      keystrokes: typed.length,
      eventCount: events.length,
      params: events[0],
      collectIntercepts: collect.length,
    },
    null,
    2,
  ),
)
