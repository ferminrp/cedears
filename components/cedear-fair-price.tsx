import Link from "next/link"
import {
  FAIR_GAP_PCT,
  fairPriceVerdict,
  formatRate,
  gapVsReference,
} from "@/lib/market"

const GAUGE_LIMIT = 5

const pct = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 })

/** Whether buying in pesos means paying more or less per dollar than in the most traded CEDEARs. */
export function CedearFairPrice({
  ticker,
  implied,
  reference,
  hasPrice,
  usdUnderlying,
}: {
  ticker: string
  implied: number | null
  reference: number | null
  hasPrice: boolean
  usdUnderlying: boolean
}) {
  const gap = gapVsReference(implied, reference)

  if (gap === null || implied === null) {
    const reason = !hasPrice
      ? `${ticker} no tiene precio en BYMA hoy, así que no hay con qué comparar.`
      : !usdUnderlying
        ? "La acción no cotiza en dólares, así que no se puede calcular el dólar implícito."
        : implied !== null && reference !== null
          ? `El dólar que surge de ${ticker} se aleja demasiado del resto. Suele pasar cuando el último precio quedó viejo o cuando cambió el ratio: mirá las puntas en tu broker antes de operar.`
          : "Falta el precio de la acción para compararlo."
    return (
      <Panel title="Sin referencia de precio">
        <p className="text-pretty">{reason}</p>
      </Panel>
    )
  }

  const verdict = fairPriceVerdict(gap)
  const gapText = `${pct.format(Math.abs(gap))}%`
  const title =
    verdict === "fair" ? "Está a precio justo" : `Está ${gapText} más ${verdict === "cheap" ? "barato" : "caro"}`
  const position = 50 + (Math.max(-GAUGE_LIMIT, Math.min(GAUGE_LIMIT, gap)) / GAUGE_LIMIT) * 50
  const comparison =
    verdict === "fair"
      ? "prácticamente igual que en los CEDEARs más operados"
      : `cuando en los más operados se paga ${formatRate(reference)}`

  return (
    <Panel title={title}>
      <p className="text-pretty tabular-nums">
        Comprar {ticker} en pesos equivale a pagar un dólar de {formatRate(implied)}, {comparison}.
      </p>
      <div aria-hidden="true">
        <div className="relative my-[var(--space-s)] h-1.5 rounded-full bg-neutral-5">
          <span
            className="absolute inset-y-0 bg-gui-1"
            style={{
              left: `${50 - (FAIR_GAP_PCT / GAUGE_LIMIT) * 50}%`,
              right: `${50 - (FAIR_GAP_PCT / GAUGE_LIMIT) * 50}%`,
            }}
          />
          <span
            className="absolute top-1/2 size-4.5 -translate-1/2 rounded-full border-[5px] border-foreground bg-background"
            style={{ left: `clamp(9px, ${position}%, calc(100% - 9px))` }}
          />
        </div>
        <p className="flex justify-between text-xs text-muted-foreground">
          <span>{GAUGE_LIMIT}% más barato</span>
          <span>{GAUGE_LIMIT}% más caro</span>
        </p>
      </div>
      <Link href="/dolar-cable" className="text-sm font-medium text-gui-1 hover:underline">
        Ver el dólar de cada CEDEAR
      </Link>
    </Panel>
  )
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section
      aria-labelledby="precio-justo"
      className="flex flex-col gap-[var(--space-m)] rounded-[var(--radius-l)] bg-muted p-[var(--space-xl)]"
    >
      <h2
        id="precio-justo"
        className="text-[length:var(--size-l)] leading-[var(--line-l)] font-semibold tracking-[var(--letter-spacing-l)]"
      >
        {title}
      </h2>
      {children}
    </section>
  )
}
