import { cn } from "@/lib/utils"

const pctFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Daily change: arrow + colour + number, so it reads without relying on colour. */
export function PriceChange({
  value,
  className,
}: {
  value: number | null | undefined
  className?: string
}) {
  if (value == null || !Number.isFinite(value)) {
    return <span className={cn("text-muted-foreground", className)}>—</span>
  }
  const text = `${pctFormatter.format(Math.abs(value))}%`
  if (value === 0) {
    return <span className={cn("tabular-nums text-muted-foreground", className)}>{text}</span>
  }
  const up = value > 0
  return (
    <span
      className={cn(
        "whitespace-nowrap tabular-nums",
        up ? "text-success" : "text-destructive",
        className,
      )}
    >
      <span aria-hidden="true" className="mr-1 text-[0.8em]">
        {up ? "▲" : "▼"}
      </span>
      <span className="sr-only">{up ? "Sube " : "Baja "}</span>
      {text}
    </span>
  )
}
