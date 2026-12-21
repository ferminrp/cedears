import type { Metadata } from "next"
import Link from "next/link"
import { CategoryCompanyStack } from "@/components/category-company-stack"
import { SiteFooter, footerLinkClassName } from "@/components/site-footer"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { CATEGORY_GUIDE_LINK } from "@/lib/category-content"
import {
  categoriesIndexDescription,
  categoriesIndexHeading,
  categoriesIndexTitle,
  getCategoryIndex,
} from "@/lib/cedear-tags"
import { getCedearBases } from "@/lib/get-cedears"
import { absoluteCanonical } from "@/lib/canonical"
import { buildPageOpenGraph, siteConfig } from "@/lib/site"

export const revalidate = 86400

export async function generateMetadata(): Promise<Metadata> {
  let categoryCount = 0

  try {
    const bases = await getCedearBases()
    categoryCount = getCategoryIndex(bases).length
  } catch {
    // Keep default metadata when the remote list is unavailable.
  }

  const title = categoriesIndexTitle()
  const fullTitle = `${title} | ${siteConfig.name}`
  const description = categoriesIndexDescription(categoryCount)

  return {
    title,
    description,
    alternates: {
      canonical: absoluteCanonical("/categorias"),
    },
    openGraph: buildPageOpenGraph({
      title: fullTitle,
      description,
      url: "/categorias",
    }),
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [siteConfig.ogImage.url],
    },
  }
}

export default async function CategoriasPage() {
  const heading = categoriesIndexHeading()
  let content
  let categoryCount = 0

  try {
    const bases = await getCedearBases()
    const categories = getCategoryIndex(bases)
    categoryCount = categories.length

    content = (
      <ul className="divide-y border-t border-border/60">
        {categories.map(({ tag, href, count, previewTickers }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex items-center justify-between gap-4 py-3 transition-colors hover:text-foreground"
            >
              <span className="font-medium">{tag}</span>
              <CategoryCompanyStack
                previewTickers={previewTickers}
                totalCount={count}
              />
            </Link>
          </li>
        ))}
      </ul>
    )
  } catch {
    content = (
      <Alert variant="destructive">
        <AlertTitle>Error al cargar los datos</AlertTitle>
        <AlertDescription>
          No se pudo obtener el listado de categorías. Intentá recargar la página en
          unos minutos.
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <>
      <header className="flex flex-col gap-3">
        <h1 className="text-balance text-[length:var(--size-xl)] leading-[var(--line-xl)] font-semibold tracking-[var(--letter-spacing-xl)] md:text-[length:var(--size-xxl)] md:leading-[var(--line-xxl)]">
          {heading}
        </h1>
        <p className="max-w-[38em] text-pretty text-muted-foreground">
          Los CEDEARs son certificados que cotizan en pesos o dólares en Argentina
          y representan acciones o ETFs del exterior.
          {categoryCount > 0 ? (
            <>
              {" "}
              Explorá {categoryCount} categorías con precios y ratios, o leé{" "}
            </>
          ) : (
            <> Para empezar, leé </>
          )}
          <Link
            href={CATEGORY_GUIDE_LINK.href}
            className="text-foreground underline underline-offset-4"
          >
            {CATEGORY_GUIDE_LINK.linkText}
          </Link>
          .
        </p>
      </header>

      {content}

      <SiteFooter>
        <Link href="/nuevos-cedears" className={footerLinkClassName}>
          Nuevos CEDEARs
        </Link>
        {" · "}
        <Link href="/" className={footerLinkClassName}>
          Volver al listado completo
        </Link>
        {" · "}
        Datos de{" "}
        <a
          href="https://data912.com"
          target="_blank"
          rel="noopener noreferrer"
          className={footerLinkClassName}
        >
          data912
        </a>
        .
      </SiteFooter>
    </>
  )
}
