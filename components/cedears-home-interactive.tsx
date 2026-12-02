'use client'

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { CedearsList } from '@/components/cedears-list'
import type { Cedear } from '@/lib/cedears'
import { HOME_TABLE_LIMIT } from '@/lib/home-page'

const NO_CEDEARS: Cedear[] = []

type CedearsHomeInteractiveProps = {
  tableCaption?: ReactNode
}

function hideStaticHomeBlock() {
  document.getElementById('cedears-home-static-block')?.setAttribute('hidden', 'hidden')
}

export function CedearsHomeInteractive({ tableCaption }: CedearsHomeInteractiveProps) {
  const [cedears, setCedears] = useState<Cedear[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const loadStarted = useRef(false)

  const loadCedears = useCallback(() => {
    if (loadStarted.current) return
    loadStarted.current = true

    void fetch('/api/cedears-live')
      .then((res) => {
        if (!res.ok) throw new Error(`cedears-live ${res.status}`)
        return res.json() as Promise<Cedear[]>
      })
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          // The static table is hidden in the layout effect below, in the same
          // commit that renders the interactive one. Hiding it here, before
          // React rendered, left one frame with neither table and the page
          // below jumped up and back down.
          setCedears(data)
        } else {
          setLoadError(true)
        }
      })
      .catch(() => {
        setLoadError(true)
      })
  }, [])

  // Layout effect: runs after the interactive table is in the DOM but before
  // paint, so the swap static → interactive happens in a single frame.
  useLayoutEffect(() => {
    if (cedears !== null) hideStaticHomeBlock()
  }, [cedears])

  if (loadError) {
    return null
  }

  return (
    <CedearsList
      cedears={cedears ?? NO_CEDEARS}
      tableCaption={cedears ? tableCaption : undefined}
      loadJsonOnInteraction={cedears === null ? loadCedears : undefined}
      toolbarOnlyUntilData={cedears === null}
      previewRowLimit={HOME_TABLE_LIMIT}
    />
  )
}
