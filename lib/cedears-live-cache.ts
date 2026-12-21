import { unstable_cache } from "next/cache"
import type { Cedear } from "@/lib/cedears"

export type CedearsLivePayload = {
  cedears: Cedear[]
  livePricesFetchedAtIso: string
  /**
   * True when Yahoo was needed for missing underlyings and neither fresh nor
   * stale prices could fill them. Must not be written to the live cache.
   */
  yahooUnderlyingIncomplete: boolean
}

/**
 * unstable_cache stores whatever the loader returns. A Yahoo total miss that
 * leaves underlying prices empty must throw so vinext keeps the previous good
 * KV entry on background refresh; on a cold miss the wrapper returns the
 * incomplete payload without storing it.
 */
class CedearsLiveCacheRejectedError extends Error {
  readonly payload: CedearsLivePayload

  constructor(payload: CedearsLivePayload) {
    super("cedears-live-cache-rejected")
    this.name = "CedearsLiveCacheRejectedError"
    this.payload = payload
  }
}

export function cacheCedearsLivePayload(
  load: () => Promise<CedearsLivePayload>,
  keyParts: string[],
  revalidateSeconds: number,
): () => Promise<CedearsLivePayload> {
  // Same-isolate fallback when a sync revalidate throws (vinext already keeps
  // the KV entry on background revalidation failures).
  let lastGood: CedearsLivePayload | null = null

  const cached = unstable_cache(
    async () => {
      const data = await load()
      if (data.yahooUnderlyingIncomplete) {
        throw new CedearsLiveCacheRejectedError(data)
      }
      return data
    },
    keyParts,
    { revalidate: revalidateSeconds },
  )

  return async () => {
    try {
      const data = await cached()
      lastGood = data
      return data
    } catch (error) {
      if (!(error instanceof CedearsLiveCacheRejectedError)) {
        throw error
      }
      if (lastGood) return lastGood
      // Cold miss with no prior good entry: serve incomplete without caching it.
      return error.payload
    }
  }
}
