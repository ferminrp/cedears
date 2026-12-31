import { cache } from "react"
import YahooFinance from "yahoo-finance2"

const SESSION_TTL_MS = 30 * 60 * 1000

// The library exports its cookie jar only as a type, so take the class from
// the jar it creates by default.
const CookieJar = new YahooFinance({ suppressNotices: ["yahooSurvey"] })._opts.cookieJar!
  .constructor as new (store?: unknown) => {
  store: unknown
  serializeSync(): unknown
}
const deserializeJar = (
  CookieJar as unknown as { deserializeSync(data: string): { store: unknown } }
).deserializeSync.bind(CookieJar)

/** Cookies and crumb of the last session that worked, as plain data. */
let session: { cookies: string; expiresAt: number } | null = null

/**
 * One client per request, with its own cookie jar. On Workers a request can't
 * await another request's I/O, and the library shares pending promises through
 * its queue and its default (global) cookie jar: pages hung ("code had hung",
 * HTTP 500) or lost every Yahoo price. Only finished sessions are reused.
 */
export function createYahooClient() {
  const saved = session && session.expiresAt > Date.now() ? session.cookies : null
  const cookieJar = new CookieJar(saved ? deserializeJar(saved).store : undefined)
  let reusesSession = saved !== null

  return new YahooFinance({
    suppressNotices: ["yahooSurvey"],
    queue: { concurrency: 4 },
    cookieJar: cookieJar as never,
    fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
      const response = await fetch(input, init)
      // Only data requests carry the crumb; they prove whether the session works.
      if (new URL(input instanceof Request ? input.url : input).searchParams.has("crumb")) {
        if (response.ok && !reusesSession) {
          reusesSession = true
          session = {
            cookies: JSON.stringify(cookieJar.serializeSync()),
            expiresAt: Date.now() + SESSION_TTL_MS,
          }
        } else if (response.status === 401 || response.status === 403) {
          session = null
        }
      }
      return response
    },
  })
}

export type YahooClient = ReturnType<typeof createYahooClient>

/** One client per server render; outside a render, one per call. */
export const getYahooClient = cache(createYahooClient)
