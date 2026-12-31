import type { Metadata } from 'next'
import Link from 'next/link'
import { getCedears } from '@/lib/get-cedears'
import { HomeListing } from '@/components/home-listing'
import { MarketPanel } from '@/components/market-panel'
import { SiteSearch } from '@/components/site-search'
import { CedearsTickerAzIndex } from '@/components/cedears-ticker-az-index'
import { SiteFooter, footerLinkClassName } from '@/components/site-footer'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { absoluteCanonical } from '@/lib/canonical'
import { getSiteUrl, siteConfig, buildPageOpenGraph } from '@/lib/site'
import {
  HOME_INTRO,
  HOME_PAGE_DESCRIPTION,
  HOME_PAGE_TITLE,
  compareCedearsByTradedValueDesc,
  buildTickerAzGroups,
  selectHomeTableCedears,
} from '@/lib/home-page'
import { arIsoDay, isBymaRegularSessionOpen, quoteSessionDay } from '@/lib/byma-hours'
import { getCedearHistorical } from '@/lib/historical'
import { summarizeImplicitDollar } from '@/lib/implicit-dollar'
import { summarizeMarket } from '@/lib/market'
import { buildQualifiedNuevosRows } from '@/lib/nuevos-cedears'
import { tryLoad } from '@/lib/try-load'
import { getUnderlyingEvents, upcomingEvents } from '@/lib/underlying-events'

export const revalidate = 300

export const metadata: Metadata = {
  title: { absolute: HOME_PAGE_TITLE },
  description: HOME_PAGE_DESCRIPTION,
  alternates: {
    canonical: absoluteCanonical('/'),
  },
  openGraph: buildPageOpenGraph({
    title: HOME_PAGE_TITLE,
    description: HOME_PAGE_DESCRIPTION,
    url: '/',
  }),
}

function HomeJsonLd({ cedearCount }: { cedearCount: number }) {
  const siteUrl = getSiteUrl()

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: siteConfig.name,
        description: siteConfig.description,
        inLanguage: 'es-AR',
      },
      {
        '@type': 'WebPage',
        '@id': `${siteUrl}/#webpage`,
        url: siteUrl,
        name: HOME_PAGE_TITLE,
        description: HOME_PAGE_DESCRIPTION,
        inLanguage: 'es-AR',
        isPartOf: { '@id': `${siteUrl}/#website` },
      },
      {
        '@type': 'Dataset',
        '@id': `${siteUrl}/#dataset`,
        name: 'Listado de CEDEARs en Argentina',
        description:
          'Base de datos gratuita y actualizada de CEDEARs con ticker, empresa, mercado de origen, ratio de conversión, precios ARS/US/MEP/CCL, volumen, prima y tags, lista para exportar y compartir con agentes de IA.',
        inLanguage: 'es-AR',
        isAccessibleForFree: true,
        keywords: siteConfig.keywords.join(', '),
        spatialCoverage: {
          '@type': 'Place',
          name: 'Argentina',
        },
        ...(cedearCount > 0 ? { size: `${cedearCount} CEDEARs` } : {}),
      },
    ],
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  )
}

const SEARCH_EXAMPLES = [
  { label: 'Google', href: '/cedear/GOOGL' },
  { label: 'Mercado Libre', href: '/cedear/MELI' },
  { label: 'S&P 500', href: '/cedear/SPY' },
  { label: 'Oro', href: '/cedear/GLD' },
  { label: 'Petróleo', href: '/categoria/petroleo-y-gas' },
  { label: 'Los que pagan dividendos', href: '/dividendos' },
]

const GUIDES = [
  {
    href: '/como-comprar-cedears',
    title: 'Cómo comprar tu primer CEDEAR',
    detail: 'Cuenta, ticker y orden límite',
  },
  {
    href: '/alycs',
    title: 'Qué broker cobra menos',
    detail: 'Comisiones publicadas de cada uno',
  },
  {
    href: '/ratios',
    title: 'Cuántos CEDEARs son una acción',
    detail: 'Tabla de ratios y calculadora',
  },
  {
    href: '/dolar-mep',
    title: '¿Pesos, MEP o cable?',
    detail: 'El dólar que pagás en cada CEDEAR',
  },
]

/** CEDEARs whose events are worth the front page. */
const EVENTS_FROM_TOP = 60

function dayMonth(isoDay: string): string {
  const [, month, day] = isoDay.split('-')
  return `${day}/${month}`
}

function marketStatus(sessionDay: string | null): string {
  if (isBymaRegularSessionOpen() && sessionDay === arIsoDay()) return 'Mercado abierto'
  if (!sessionDay) return 'Últimos precios disponibles'
  const [year, month, day] = sessionDay.split('-')
  return `Mercado cerrado. Cierre del ${day}/${month}/${year}`
}

const sectionTitleClassName =
  'text-[length:var(--size-l)] leading-[var(--line-l)] font-semibold tracking-[var(--letter-spacing-l)]'

async function HomeData() {
  const cedears = await getCedears()
  const [events, history] = await Promise.all([
    getUnderlyingEvents(cedears),
    tryLoad(() => getCedearHistorical('SPY')),
  ])

  const spyPrice = cedears.find((c) => c.Cedears === 'SPY')?.price ?? null
  const byTraded = [...cedears].sort(compareCedearsByTradedValueDesc).map((c) => c.Cedears)
  const topTickers = byTraded.slice(0, EVENTS_FROM_TOP)
  const upcoming = upcomingEvents(
    events.filter((event) => topTickers.includes(event.ticker)),
    arIsoDay(),
    byTraded,
  )
  const mep = summarizeImplicitDollar(cedears, 'mep')
  const summary = summarizeMarket(cedears)

  return (
    <>
      <HomeJsonLd cedearCount={cedears.length} />
      <MarketPanel
        summary={summary}
        mepRate={mep.count > 0 ? mep.average : null}
        status={marketStatus(quoteSessionDay(history?.at(-1), spyPrice))}
      />

      <HomeListing
        initialRows={selectHomeTableCedears(cedears.filter((c) => c.price !== null))}
        pricedCount={cedears.filter((c) => c.price !== null).length}
        reference={summary.referenceCcl}
        yields={Object.fromEntries(
          events.filter((e) => e.yieldPct > 0).map((e) => [e.ticker, e.yieldPct]),
        )}
        newTickers={buildQualifiedNuevosRows()
          .sort((a, b) => b.detectedSince.localeCompare(a.detectedSince))
          .map((row) => row.ticker)}
      />

      <div className="grid gap-[var(--space-xxl)] md:grid-cols-2 md:gap-16">
        {upcoming.length > 0 ? (
          <section aria-labelledby="lo-que-viene">
            <h2 id="lo-que-viene" className={sectionTitleClassName}>
              Lo que viene
            </h2>
            <ul className="mt-[var(--space-s)]">
              {upcoming.map((event) => (
                <li key={`${event.ticker}-${event.title}`} className="border-b border-border">
                  <Link
                    href={`/cedear/${event.ticker}`}
                    className="group flex gap-[var(--space-xl)] py-[var(--space-m)]"
                  >
                    <time dateTime={event.date} className="w-12 shrink-0 font-medium tabular-nums">
                      {dayMonth(event.date)}
                    </time>
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium group-hover:underline">{event.title}</span>
                      <span className="text-muted-foreground">{event.detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-[var(--space-s)] flex gap-[var(--space-xl)] text-sm font-medium text-gui-1">
              <Link href="/earnings" className="inline-flex min-h-11 items-center hover:underline">
                Todos los resultados
              </Link>
              <Link href="/dividendos" className="inline-flex min-h-11 items-center hover:underline">
                Todos los dividendos
              </Link>
            </p>
          </section>
        ) : null}
        <section aria-labelledby="antes-de-comprar">
          <h2 id="antes-de-comprar" className={sectionTitleClassName}>
            Antes de comprar
          </h2>
          <ul className="mt-[var(--space-s)]">
            {GUIDES.map((guide) => (
              <li key={guide.href} className="border-b border-border">
                <Link href={guide.href} className="group flex flex-col py-[var(--space-m)]">
                  <span className="font-medium group-hover:underline">{guide.title}</span>
                  <span className="text-muted-foreground">{guide.detail}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <CedearsTickerAzIndex groups={buildTickerAzGroups(cedears)} />
    </>
  )
}

export default async function Page() {
  // Awaited here (not streamed) so the listing is in the first HTML.
  const content = await tryLoad(HomeData)

  return (
    <>
      <div className="flex flex-col gap-[var(--space-l)] md:pt-[var(--space-l)]">
        <h1 className="max-w-[13em] text-balance text-[length:var(--size-xl)] leading-[var(--line-xl)] font-semibold tracking-[var(--letter-spacing-xl)] md:text-[length:var(--size-xxl)] md:leading-[var(--line-xxl)]">
          Todos los CEDEARs, y si están a precio justo
        </h1>
        <SiteSearch size="hero" className="md:max-w-3xl" />
        <ul className="flex flex-wrap gap-x-[var(--space-xl)] text-sm font-medium">
          {SEARCH_EXAMPLES.map((example) => (
            <li key={example.href}>
              <Link
                href={example.href}
                className="inline-flex min-h-9 items-center underline decoration-neutral-5 underline-offset-4 hover:decoration-foreground pointer-coarse:min-h-11"
              >
                {example.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {content ?? (
        <Alert variant="destructive">
          <AlertTitle>Error al cargar los datos</AlertTitle>
          <AlertDescription>
            No se pudo obtener la lista de CEDEARs. Intentá recargar la página en unos
            minutos.
          </AlertDescription>
        </Alert>
      )}

      <section aria-labelledby="sobre-cedears" className="flex max-w-3xl flex-col gap-[var(--space-m)]">
        <h2 id="sobre-cedears" className={sectionTitleClassName}>
          ¿Qué son los CEDEARs?
        </h2>
        <p className="text-pretty text-muted-foreground">
          Los CEDEARs (Certificados de Depósito Argentinos) permiten invertir en
          acciones de empresas extranjeras desde la bolsa argentina (BYMA), en pesos
          argentinos. Cada uno representa una parte de la acción, según su{' '}
          <Link href="/ratios" className="text-foreground underline underline-offset-4">
            ratio de conversión
          </Link>
          .
        </p>
        <p className="text-pretty text-muted-foreground">{HOME_INTRO}</p>
      </section>

      <SiteFooter>
        Listado provisto por{' '}
        <a
          href="https://github.com/ferminrp/google-sheets-argento"
          target="_blank"
          rel="noopener noreferrer"
          className={footerLinkClassName}
        >
          google-sheets-argento
        </a>
        . Precios de{' '}
        <a
          href="https://data912.com"
          target="_blank"
          rel="noopener noreferrer"
          className={footerLinkClassName}
        >
          data912
        </a>
        {' '}y Yahoo Finance.
      </SiteFooter>
    </>
  )
}
