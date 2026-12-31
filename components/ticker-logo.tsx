"use client"

import { useState } from "react"
import { logoUrl } from "@/lib/logo"
import { cn } from "@/lib/utils"

function tickerInitial(ticker: string): string {
  const normalized = ticker.trim().toUpperCase()
  return normalized.charAt(0) || "?"
}

export function TickerLogo({
  ticker,
  className,
}: {
  ticker: string
  className?: string
}) {
  const [imageVisible, setImageVisible] = useState(false)
  const src = logoUrl(ticker)

  const [visibilityKey, setVisibilityKey] = useState({ ticker, src })
  if (visibilityKey.ticker !== ticker || visibilityKey.src !== src) {
    setVisibilityKey({ ticker, src })
    setImageVisible(false)
  }

  const syncImageState = (img: HTMLImageElement) => {
    setImageVisible(img.naturalWidth > 0)
  }

  return (
    <span
      className={cn(
        "relative inline-flex size-8 shrink-0 rounded-md text-sm font-medium",
        className,
      )}
    >
      <span
        aria-hidden
        className="flex size-full items-center justify-center rounded-[inherit] bg-muted text-muted-foreground"
      >
        {tickerInitial(ticker)}
      </span>
      <img
        ref={(node) => {
          if (!node) return
          if (node.complete) syncImageState(node)
        }}
        src={src}
        alt=""
        width={32}
        height={32}
        className={cn(
          "absolute inset-0 size-full rounded-[inherit] bg-muted object-contain dark:bg-white",
          imageVisible ? "opacity-100" : "opacity-0",
        )}
        loading="lazy"
        decoding="async"
        onLoad={(event) => syncImageState(event.currentTarget)}
        onError={() => setImageVisible(false)}
      />
    </span>
  )
}
