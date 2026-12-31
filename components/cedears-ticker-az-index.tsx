import type { TickerAzGroup } from '@/lib/home-page'

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function renderTickerLinks(tickers: string[]): string {
  return tickers
    .map(
      (ticker) =>
        `<a href="/cedear/${escapeHtml(ticker)}">${escapeHtml(ticker)}</a>`,
    )
    .join(' ')
}

export function CedearsTickerAzIndex({ groups }: { groups: TickerAzGroup[] }) {
  if (groups.length === 0) return null

  // Closed by default; the links are still in the HTML for crawlers.
  return (
    <details
      id="indice-az"
      className="group rounded-[var(--radius-l)] ring-1 ring-border ring-inset"
    >
      <summary className="flex min-h-15 cursor-pointer list-none items-center justify-between gap-4 px-[var(--space-xl)] [&::-webkit-details-marker]:hidden">
        <h2
          id="indice-az-titulo"
          className="text-[length:var(--size-l)] leading-[var(--line-l)] font-semibold tracking-[var(--letter-spacing-l)]"
        >
          Índice A–Z de CEDEARs
        </h2>
        <span aria-hidden="true" className="text-muted-foreground group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="px-[var(--space-xl)] pb-[var(--space-xl)] flex flex-col gap-4">
        {groups.map(({ letter, tickers }) => (
          <div key={letter} className="min-w-0">
            <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {letter}
            </h3>
            <p
              className="ch-az-line"
              dangerouslySetInnerHTML={{
                __html: renderTickerLinks(tickers),
              }}
            />
          </div>
        ))}
      </div>
    </details>
  )
}
