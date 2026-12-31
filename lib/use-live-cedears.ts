"use client"

import { useCallback, useState } from "react"
import type { Cedear } from "@/lib/cedears"

// Shared by the header search, the home search and the listing: one download per visit.
let request: Promise<Cedear[]> | null = null

function loadLiveCedears(): Promise<Cedear[]> {
  request ??= fetch("/api/cedears-live")
    .then(async (res) => {
      if (!res.ok) throw new Error(`cedears-live ${res.status}`)
      const data: unknown = await res.json()
      if (!Array.isArray(data) || data.length === 0) throw new Error("cedears-live vacío")
      return data as Cedear[]
    })
    .catch((error) => {
      request = null // let the next interaction retry
      throw error
    })
  return request
}

export type LiveCedears = {
  cedears: Cedear[] | null
  failed: boolean
  load: () => void
}

/** Full listing with quotes, downloaded the first time `load` is called. */
export function useLiveCedears(): LiveCedears {
  const [cedears, setCedears] = useState<Cedear[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(() => {
    loadLiveCedears().then(
      (data) => {
        setCedears(data)
        setFailed(false)
      },
      () => setFailed(true),
    )
  }, [])

  return { cedears, failed, load }
}
