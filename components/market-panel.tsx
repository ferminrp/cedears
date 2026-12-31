import Link from "next/link"
import { formatMillions, formatRate, type MarketSummary, type Mover } from "@/lib/market"
import { PriceChange } from "@/components/price-change"

function Movers({ title, items }: { title: string; items: Mover[] }) {
  if (items.length === 0) return null
  return (
    <div className="min-w-0 flex-1">
      <h3 className="text-sm font-medium text-muted-foreground">{title}*</h3>
      <ul>
        {items.map((item) => (
          <li key={item.ticker}>
            <Link
              href={`/cedear/${item.ticker}`}
              className="flex min-h-9 items-center justify-between gap-[var(--space-m)] hover:underline pointer-coarse:min-h-11"
            >
              <span className="font-medium">{item.ticker}</span>
              <PriceChange value={item.pctChange} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Figure({
  label,
  value,
  note,
  href,
}: {
  label: string
  value: string
  note: string
  href?: string
}) {
  return (
    <div className="flex flex-col">
      <dt className="text-sm text-muted-foreground">
        {href ? (
          <Link href={href} className="underline decoration-border underline-offset-4 hover:text-foreground">
            {label}
          </Link>
        ) : (
          label
        )}
      </dt>
      <dd className="flex flex-col">
        <span className="text-[28px] leading-9 font-semibold tracking-[-0.01em] whitespace-nowrap tabular-nums">{value}</span>
        <span className="text-xs text-muted-foreground">{note}</span>
      </dd>
    </div>
  )
}

/** The day in one glance: a sentence, how many went up or down, the dollar, the movers. */
export function MarketPanel({
  summary,
  mepRate,
  status,
}: {
  summary: MarketSummary
  mepRate: number | null
  status: string
}) {
  const { up, flat, down } = summary
  return (
    <section
      aria-labelledby="mercado-hoy"
      className="flex flex-col gap-[var(--space-xl)] rounded-[var(--radius-l)] bg-muted p-[var(--space-xl)] md:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-[var(--space-xl)] gap-y-[var(--space-xxs)]">
        <h2 id="mercado-hoy" className="text-[length:var(--size-l)] leading-[var(--line-l)] font-semibold tracking-[var(--letter-spacing-l)]">
          {summary.headline}
        </h2>
        <p className="text-sm text-muted-foreground">{status}</p>
      </div>

      {up + flat + down > 0 ? (
        <div className="flex flex-col gap-[var(--space-xs)]">
          <div aria-hidden="true" className="flex h-2.5 gap-[3px]">
            {up > 0 ? <span className="min-w-1 rounded-[3px] bg-success" style={{ flexGrow: up }} /> : null}
            {flat > 0 ? <span className="min-w-1 rounded-[3px] bg-neutral-6" style={{ flexGrow: flat }} /> : null}
            {down > 0 ? <span className="min-w-1 rounded-[3px] bg-negative-text" style={{ flexGrow: down }} /> : null}
          </div>
          <p className="flex justify-between text-sm tabular-nums">
            <span>{up} suben</span>
            {flat > 0 ? <span className="text-muted-foreground">{flat} sin cambios</span> : null}
            <span>{down} bajan</span>
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-[var(--space-xl)] lg:flex-row lg:justify-between lg:gap-[var(--space-xxl)]">
        <dl className="grid grid-cols-2 gap-[var(--space-xl)] max-sm:[&>:last-child]:col-span-2 sm:flex sm:gap-9">
          <Figure
            label="CCL en CEDEARs"
            value={formatRate(summary.referenceCcl)}
            note="Mediana de los más operados"
            href="/dolar-cable"
          />
          <Figure
            label="MEP en CEDEARs"
            value={formatRate(mepRate)}
            note="Promedio sin extremos"
            href="/dolar-mep"
          />
          <Figure
            label="Operado en pesos"
            value={summary.tradedArs > 0 ? `${formatMillions(summary.tradedArs)} M` : "—"}
            note={
              summary.top20SharePct === null
                ? "Todavía no operó"
                : `20 CEDEARs concentran el ${Math.round(summary.top20SharePct)}%`
            }
          />
        </dl>
        {summary.gainers.length + summary.losers.length > 0 ? (
          <div className="flex flex-1 gap-[var(--space-xxl)] lg:max-w-md">
            <Movers title="Más suben" items={summary.gainers} />
            <Movers title="Más bajan" items={summary.losers} />
          </div>
        ) : null}
      </div>
      {summary.gainers.length + summary.losers.length > 0 ? (
        <p className="text-xs text-muted-foreground">
          {summary.tradedArs > 0
            ? "* Entre los que más operan."
            : "* Entre los que más operan. Variación del último cierre."}
        </p>
      ) : null}
    </section>
  )
}
