import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { CedearCompanyProfile } from "@/components/cedear-company-profile"
import { CedearDetailActionBar } from "@/components/cedear-detail-action-bar"
import { CedearDividendSummary } from "@/components/cedear-dividend-summary"
import { CedearFaqs } from "@/components/cedear-faqs"
import { CedearNews } from "@/components/cedear-news"
import { CedearBuyCalculator } from "@/components/cedear-buy-calculator"
import { CedearFairPrice } from "@/components/cedear-fair-price"
import { PriceChange } from "@/components/price-change"
import { buttonVariants } from "@/components/ui/button"
import { CedearPriceChart } from "@/components/cedear-price-chart"
import { SiteFooter, footerLinkClassName } from "@/components/site-footer"
import {
  buildCedearDetailTitle,
  cedearCompanyLabel,
} from "@/lib/cedear-display"
import { buildCedearFaqs } from "@/lib/cedear-faqs"
import { getCategoryDisplay } from "@/lib/category-content"
import { canonicalTagSlugFromTag, categoryPath } from "@/lib/cedear-tags"
import {
  formatArs,
  formatRatio,
  formatUnderlyingPrice,
  formatUsd,
  implicitFxRate,
  parseRatio,
  sharesPerCedear,
} from "@/lib/cedears"
import { quoteSessionDay } from "@/lib/byma-hours"
import { shortCedearName } from "@/lib/cedear-names"
import { supportsUsdFairValueMetrics, underlyingSectionTitle } from "@/lib/cedear-underlying"
import { companyDescription } from "@/lib/company-descriptions"
import { formatUnderlyingYieldPercent } from "@/lib/dividend-display"
import { tradedValueArs } from "@/lib/home-page"
import {
  formatGap,
  formatMillions,
  formatRate,
  gapVsReference,
  impliedCcl,
  referenceCcl,
} from "@/lib/market"
import { buildPriceSeries, thinSeries, yearBreakdown, yearRangeUsd } from "@/lib/price-history"
import { getUnderlyingHistory } from "@/lib/underlying-history"
import { cn } from "@/lib/utils"
import { getCompanyNews } from "@/lib/company-news"
import {
  getCedearBases,
  getCedearByTicker,
  getCedears,
} from "@/lib/get-cedears"
import {
  getPrimaryCedearTag,
  getCedearPeers,
} from "@/lib/similar-cedears"
import { cedearYahooSymbol } from "@/lib/cedear-yahoo"
import { formatDateInEastern } from "@/lib/dividend-display"
import {
  getUnderlyingDividends,
  getUnderlyingPaysDividends,
} from "@/lib/underlying-dividends"
import { getCedearHistorical } from "@/lib/historical"
import { getUnderlyingProfile } from "@/lib/underlying-profile"
import { TickerLogo } from "@/components/ticker-logo"
import { absoluteCanonical } from "@/lib/canonical"
import { getSiteUrl, buildPageOpenGraph } from "@/lib/site"

export const revalidate = 3600
export const dynamicParams = true

type PageProps = {
  params: Promise<{ ticker: string }>
}

export async function generateStaticParams() {
  const bases = await getCedearBases()
  const omitTicker = process.env.CEDEARS_OMIT_STATIC_TICKER?.trim().toUpperCase()
  return bases
    .filter(
      (cedear) =>
        !omitTicker || cedear.Cedears.trim().toUpperCase() !== omitTicker,
    )
    .map((cedear) => ({ ticker: cedear.Cedears }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { ticker } = await params
  const cedear = await getCedearByTicker(ticker)

  if (!cedear) {
    notFound()
  }

  const yahooSymbol = cedearYahooSymbol(cedear)
  const paysDividends = await getUnderlyingPaysDividends(yahooSymbol)
  const title = buildCedearDetailTitle(cedear, paysDividends === true)
  const empresa = cedearCompanyLabel(cedear)
  const priceSnippet =
    cedear.price !== null ? ` Cotiza a ${formatArs(cedear.price)}.` : ""
  const description = `¿Existe CEDEAR de ${cedear.TickerOriginal}? Sí: ${cedear.Cedears} (${empresa}). Ratio ${formatRatio(cedear.Ratio)}, precio, MEP, cable y gráfico histórico.${priceSnippet}`
  const canonical = absoluteCanonical(`/cedear/${cedear.Cedears}`)

  return {
    title,
    description,
    keywords: [
      `cedear ${cedear.TickerOriginal}`,
      `existe cedear de ${cedear.TickerOriginal}`,
      `cedear ${cedear.Cedears}`,
      cedear.Name.toLowerCase(),
      "cedears argentina",
      "byma",
    ],
    alternates: { canonical },
    openGraph: buildPageOpenGraph({ title, description, url: canonical }),
  }
}

function CedearJsonLd({
  cedear,
  faqs,
  pageTitle,
  primaryTag,
}: {
  cedear: NonNullable<Awaited<ReturnType<typeof getCedearByTicker>>>
  faqs: ReturnType<typeof buildCedearFaqs>
  pageTitle: string
  primaryTag: string | null
}) {
  const siteUrl = getSiteUrl()
  const pageUrl = `${siteUrl}/cedear/${cedear.Cedears}`
  const empresa = cedearCompanyLabel(cedear)

  const breadcrumbItems: {
    "@type": "ListItem"
    position: number
    name: string
    item?: string
  }[] = [
    {
      "@type": "ListItem",
      position: 1,
      name: "Mercado",
      item: `${siteUrl}/`,
    },
  ]

  if (primaryTag) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: breadcrumbItems.length + 1,
      name: primaryTag,
      item: `${siteUrl}${categoryPath(primaryTag)}`,
    })
  }

  breadcrumbItems.push({
    "@type": "ListItem",
    position: breadcrumbItems.length + 1,
    name: cedear.Cedears,
    item: pageUrl,
  })

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: pageTitle,
        description: `Información del CEDEAR ${cedear.Cedears} (${empresa}) en Argentina.`,
        inLanguage: "es-AR",
        isPartOf: { "@id": `${siteUrl}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: breadcrumbItems,
      },
      {
        "@type": "FinancialProduct",
        name: `CEDEAR ${cedear.Cedears}`,
        description: `Certificado de Depósito Argentino de ${cedear.Name} (${cedear.TickerOriginal}).`,
        category: "CEDEAR",
        provider: {
          "@type": "Organization",
          name: "BYMA",
        },
        identifier: cedear.Cedears,
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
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

function normalizeCedearTicker(ticker: string): string {
  return ticker.trim().toUpperCase()
}

const sectionTitleClassName =
  "text-[length:var(--size-l)] leading-[var(--line-l)] font-semibold tracking-[var(--letter-spacing-l)]"

const signedPct = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
})

function equivalence(ratio: string): string {
  const shares = sharesPerCedear(ratio)
  if (shares !== null) return `1 CEDEAR equivale a ${shares} acciones`
  const cedears = parseRatio(ratio)
  if (cedears === null) return `Ratio ${formatRatio(ratio)}`
  if (cedears === 1) return "1 CEDEAR equivale a 1 acción"
  return `${cedears.toLocaleString("es-AR")} CEDEARs equivalen a 1 acción`
}

function BreakdownItem({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-row-reverse items-baseline justify-between gap-[var(--space-l)] border-b border-border py-[var(--space-s)] sm:flex-col sm:justify-start sm:gap-0 sm:border-0 sm:py-0">
      <dd className="font-medium tabular-nums sm:text-[26px] sm:leading-8 sm:font-semibold sm:tracking-[-0.01em]">
        {signedPct.format(value)}%
      </dd>
      <dt className="text-sm text-muted-foreground">{label}</dt>
    </div>
  )
}

export default async function CedearPage({ params }: PageProps) {
  const { ticker } = await params
  const normalized = normalizeCedearTicker(ticker)
  const cedearsPromise = getCedears()
  const historyPromise = getCedearHistorical(normalized)

  const cedears = await cedearsPromise
  const cedear =
    cedears.find((c) => normalizeCedearTicker(c.Cedears) === normalized) ?? null

  if (!cedear) {
    notFound()
  }

  const primaryTag = getPrimaryCedearTag(cedear)
  const usdUnderlying = supportsUsdFairValueMetrics(cedear)
  const yahooSymbol = cedearYahooSymbol(cedear)

  const [history, underlyingHistory, faqs, profile, news, underlyingDividends] =
    await Promise.all([
      historyPromise,
      usdUnderlying
        ? historyPromise.then((bars) =>
            bars.length > 0 ? getUnderlyingHistory(yahooSymbol, bars[0].date) : [],
          )
        : [],
      Promise.resolve(buildCedearFaqs(cedear)),
      getUnderlyingProfile(cedear.TickerOriginal),
      getCompanyNews(cedear.TickerOriginal),
      getUnderlyingDividends(yahooSymbol),
    ])

  const paysDividends =
    underlyingDividends !== null &&
    underlyingDividends.yield !== null &&
    underlyingDividends.yield > 0
  const referenceDateIso = formatDateInEastern(new Date())
  const pageTitle = buildCedearDetailTitle(cedear, paysDividends)
  const name = shortCedearName(cedear)

  const ratio = parseRatio(cedear.Ratio)
  const reference = referenceCcl(cedears)
  const implied = impliedCcl(cedear)
  const fullSeries = buildPriceSeries(history, underlyingHistory, ratio)
  const breakdown = yearBreakdown(fullSeries)
  const range = yearRangeUsd(fullSeries)
  const sessionDay = quoteSessionDay(history.at(-1), cedear.price)
  const peers = getCedearPeers(cedear, cedears)
  const description = companyDescription(cedear.Cedears)
  const traded = tradedValueArs(cedear)

  // A dollar far from the rest means the ratio can be wrong: don't derive shares from it.
  const ratioDoubtful =
    implied !== null && reference !== null && gapVsReference(implied, reference) === null

  const waysToBuy = [
    {
      label: "Pesos",
      ticker: cedear.Cedears,
      price: formatArs(cedear.price),
      rate: ratioDoubtful ? null : implied,
      when: "Tenés pesos",
      available: cedear.price !== null,
    },
    {
      label: "Dólar MEP",
      ticker: `${cedear.Cedears}D`,
      price: formatUsd(cedear.priceMep),
      rate: implicitFxRate(cedear.price, cedear.priceMep),
      when: "Tenés dólares en el país",
      available: cedear.priceMep !== null,
    },
    {
      label: "Dólar cable",
      ticker: `${cedear.Cedears}C`,
      price: formatUsd(cedear.priceCcl),
      rate: implicitFxRate(cedear.price, cedear.priceCcl),
      when: "Tenés dólares afuera",
      available: cedear.priceCcl !== null,
    },
  ].filter((way) => way.available)

  const keyFacts = [
    { label: underlyingSectionTitle(cedear), value: formatUnderlyingPrice(cedear) },
    { label: "Ratio", value: formatRatio(cedear.Ratio) },
    { label: "Operado hoy", value: traded > 0 ? `${formatMillions(traded)} M` : "Sin operaciones" },
    ...(range
      ? [{ label: "Mín. y máx. 1 año, USD", value: `${range.min.toLocaleString("es-AR", { maximumFractionDigits: 2 })} / ${range.max.toLocaleString("es-AR", { maximumFractionDigits: 2 })}` }]
      : []),
    ...(paysDividends
      ? [
          { label: "Rendimiento por dividendo", value: `${formatUnderlyingYieldPercent(underlyingDividends.yield)} anual` },
          { label: "Frecuencia", value: underlyingDividends.frequency ?? "—" },
        ]
      : []),
    { label: "Mercado de origen", value: cedear.Market },
  ]

  return (
    <>
      <CedearJsonLd
        cedear={cedear}
        faqs={faqs}
        pageTitle={pageTitle}
        primaryTag={primaryTag}
      />
      <header className="flex flex-col gap-[var(--space-xl)]">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground max-md:hidden">
          <ol className="flex flex-wrap items-center gap-1.5 break-words">
            <li>
              <Link href="/" className="hover:text-foreground">
                Mercado
              </Link>
            </li>
            {primaryTag ? (
              <>
                <li aria-hidden>/</li>
                <li>
                  <Link href={categoryPath(primaryTag)} className="hover:text-foreground">
                    {primaryTag}
                  </Link>
                </li>
              </>
            ) : null}
            <li aria-hidden>/</li>
            <li className="text-foreground">{cedear.Cedears}</li>
          </ol>
        </nav>
        <div className="flex flex-col gap-[var(--space-m)]">
          <div className="flex items-center gap-[var(--space-l)]">
            <TickerLogo ticker={cedear.TickerOriginal} className="size-12" />
            <div className="min-w-0">
              <h1 className="text-balance break-words text-[28px] leading-8 font-semibold tracking-[-0.02em] md:text-[38px] md:leading-11">
                {name}
              </h1>
              <p className="text-muted-foreground">
                {cedear.Cedears}. {equivalence(cedear.Ratio)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-[var(--space-l)]">
            {cedear.price === null ? (
              <p className="text-[length:var(--size-l)] leading-[var(--line-l)] font-semibold">
                Hoy no cotiza en BYMA
              </p>
            ) : (
              <p className="flex flex-wrap items-baseline gap-x-[var(--space-l)]">
                <span className="text-[38px] leading-11 font-semibold tracking-[-0.02em] tabular-nums md:text-[44px] md:leading-13">
                  {formatArs(cedear.price)}
                </span>
                <PriceChange value={cedear.pctChange} className="text-[18px] font-medium" />
                {sessionDay ? (
                  <span className="w-full text-sm text-muted-foreground sm:w-auto">
                    Precio del {sessionDay.slice(8)}/{sessionDay.slice(5, 7)}
                  </span>
                ) : null}
              </p>
            )}
            <Link
              href={`/portfolio?agregar=${encodeURIComponent(cedear.Cedears)}`}
              className={cn(buttonVariants({ size: "lg" }), "min-h-12 rounded-[var(--radius-m)] font-semibold max-md:hidden")}
            >
              Agregar a mi cartera
            </Link>
          </div>
        </div>
      </header>

      {/* Phones and tablets: one column, ordered price → fair price → chart → what moved it →
          calculator → ways to buy → the rest. lg+: the two wrappers become the columns. */}
      <div className="flex flex-col gap-[var(--space-xxl)] lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
        <div className="contents lg:flex lg:flex-col lg:gap-11">
          <section aria-labelledby="historico" className="order-2 flex flex-col gap-[var(--space-xl)] lg:order-none">
            <h2 id="historico" className="sr-only">
              Precio histórico
            </h2>
            <CedearPriceChart
              ticker={cedear.Cedears}
              tickerOriginal={cedear.TickerOriginal}
              points={thinSeries(fullSeries)}
            />
            {breakdown ? (
              <div className="border-t border-border pt-[var(--space-xl)]">
                <h3 className="text-[18px] leading-6 font-semibold">Qué movió el precio en el último año</h3>
                <dl className="mt-[var(--space-m)] flex flex-col sm:flex-row sm:gap-[var(--space-xl)]">
                  <BreakdownItem value={breakdown.arsPct} label="CEDEAR en pesos" />
                  <span aria-hidden="true" className="text-[22px] leading-8 text-muted-foreground max-sm:hidden">=</span>
                  <BreakdownItem value={breakdown.usdPct} label={`${name} en dólares`} />
                  <span aria-hidden="true" className="text-[22px] leading-8 text-muted-foreground max-sm:hidden">y</span>
                  <BreakdownItem value={breakdown.cclPct} label="Dólar implícito" />
                </dl>
                <p className="mt-[var(--space-m)] text-sm text-pretty text-muted-foreground">
                  Los dos efectos se multiplican, por eso no suman justo.
                </p>
              </div>
            ) : null}
          </section>

          {waysToBuy.length > 0 ? (
            <section aria-labelledby="formas" className="order-4 lg:order-none">
              <h2 id="formas" className={sectionTitleClassName}>
                {waysToBuy.length === 1 ? "Cómo comprarlo" : waysToBuy.length === 2 ? "Dos formas de comprarlo" : "Tres formas de comprarlo"}
              </h2>
              <table className="listing-table mt-[var(--space-s)]">
                <thead>
                  <tr>
                    <th scope="col" className="listing-name">Con qué pagás</th>
                    <th scope="col">Precio</th>
                    <th scope="col">Dólar implícito</th>
                    <th scope="col" className="max-sm:hidden">Conviene si</th>
                  </tr>
                </thead>
                <tbody>
                  {waysToBuy.map((way) => (
                    <tr key={way.ticker}>
                      <th scope="row" className="listing-name">
                        <span className="block font-medium">{way.label}</span>
                        <span className="block text-xs text-muted-foreground">{way.ticker}</span>
                      </th>
                      <td className="font-medium">{way.price}</td>
                      <td>{formatRate(way.rate)}</td>
                      <td className="text-muted-foreground max-sm:hidden">{way.when}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-[var(--space-m)] text-sm text-muted-foreground">
                ¿Primera vez?{" "}
                <Link href="/como-comprar-cedears" className="text-foreground underline underline-offset-4">
                  Cómo comprar CEDEARs
                </Link>{" "}
                y{" "}
                <Link href="/alycs" className="text-foreground underline underline-offset-4">
                  cuánto cobra cada broker
                </Link>
                .
              </p>
            </section>
          ) : null}

          {peers.length > 0 ? (
            <section aria-labelledby="comparar" className="order-7 lg:order-none">
              <div className="flex items-baseline justify-between gap-[var(--space-l)]">
                <h2 id="comparar" className={sectionTitleClassName}>
                  Comparalo con
                </h2>
                {primaryTag ? (
                  <Link href={categoryPath(primaryTag)} className="text-right text-sm font-medium text-gui-1 hover:underline">
                    Más de {getCategoryDisplay(canonicalTagSlugFromTag(primaryTag), primaryTag).themeLower}
                  </Link>
                ) : null}
              </div>
              <table className="listing-table mt-[var(--space-s)]">
                <thead>
                  <tr>
                    <th scope="col" className="listing-name">CEDEAR</th>
                    <th scope="col">Precio</th>
                    <th scope="col">Hoy</th>
                    <th scope="col" className="max-sm:hidden">Vs. referencia</th>
                  </tr>
                </thead>
                <tbody>
                  {peers.map((peer) => (
                    <tr key={peer.Cedears}>
                      <th scope="row" className="listing-name">
                        <Link href={`/cedear/${peer.Cedears}`} className="listing-link block truncate font-medium">
                          {shortCedearName(peer)}{" "}
                          <span className="font-normal text-muted-foreground">{peer.Cedears}</span>
                        </Link>
                      </th>
                      <td>{formatArs(peer.price)}</td>
                      <td>
                        <PriceChange value={peer.pctChange} />
                      </td>
                      <td className="max-sm:hidden">{formatGap(gapVsReference(impliedCcl(peer), reference))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          {paysDividends && underlyingDividends ? (
            <section aria-labelledby="dividendos-cedear-heading" className="order-8 lg:order-none">
              <h2 id="dividendos-cedear-heading" className={sectionTitleClassName}>
                Dividendos
              </h2>
              <div className="mt-[var(--space-s)]">
                <CedearDividendSummary
                  dividends={underlyingDividends}
                  ratio={cedear.Ratio}
                  referenceDateIso={referenceDateIso}
                />
              </div>
            </section>
          ) : null}
        </div>

        <aside aria-label={`Datos de ${name}`} className="contents lg:flex lg:flex-col lg:gap-10">
          <div className="order-1 lg:order-none">
            <CedearFairPrice
              ticker={cedear.Cedears}
              implied={implied}
              reference={reference}
              hasPrice={cedear.price !== null}
              usdUnderlying={usdUnderlying}
            />
          </div>

          {cedear.price !== null ? (
            <section aria-labelledby="calculadora" className="order-3 lg:order-none">
              <h2 id="calculadora" className={cn(sectionTitleClassName, "mb-[var(--space-xs)]")}>
                Cuánto comprás
              </h2>
              <CedearBuyCalculator name={name} price={cedear.price} cedearsPerShare={ratioDoubtful ? null : ratio} />
            </section>
          ) : null}

          <section aria-labelledby="datos-clave" className="order-5 lg:order-none">
            <h2 id="datos-clave" className={sectionTitleClassName}>
              Datos clave
            </h2>
            <dl className="mt-[var(--space-xs)]">
              {keyFacts.map((fact) => (
                <div
                  key={fact.label}
                  className="flex justify-between gap-[var(--space-l)] border-b border-border py-[var(--space-s)]"
                >
                  <dt className="text-muted-foreground">{fact.label}</dt>
                  <dd className="text-right font-medium tabular-nums">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {description || profile ? (
            <section aria-labelledby="empresa-heading" className="order-6 lg:order-none">
              <h2 id="empresa-heading" className={sectionTitleClassName}>
                {cedear.tags.includes("ETFs") ? "Qué es" : `Qué hace ${name}`}
              </h2>
              {description ? <p className="mt-[var(--space-s)] text-pretty">{description}</p> : null}
              {profile ? (
                description ? (
                  <details className="mt-[var(--space-s)]">
                    <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-gui-1 hover:underline">
                      Ficha completa, en inglés
                    </summary>
                    <CedearCompanyProfile profile={profile} showHeading={false} />
                  </details>
                ) : (
                  <div className="mt-[var(--space-s)]">
                    <CedearCompanyProfile profile={profile} showHeading={false} collapsibleDescription />
                  </div>
                )
              ) : null}
            </section>
          ) : null}
        </aside>
      </div>

      <CedearFaqs faqs={faqs} />

      {news.length > 0 ? (
        <CedearNews items={news.slice(0, 4)} tickerOriginal={cedear.TickerOriginal} />
      ) : null}

      <SiteFooter>
        Precios de{" "}
        <a
          href="https://data912.com"
          target="_blank"
          rel="noopener noreferrer"
          className={footerLinkClassName}
        >
          data912
        </a>{" "}
        y Yahoo Finance.
      </SiteFooter>

      <CedearDetailActionBar ticker={cedear.Cedears} />
    </>
  )
}
