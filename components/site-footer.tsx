import type { ReactNode } from "react"
import Link from "next/link"
import { PORTFOLIO_SECTION, SITE_SECTIONS } from "@/lib/site-sections"
import { siteConfig } from "@/lib/site"

const linkClassName =
  "font-medium text-foreground underline underline-offset-4"

/** Every page of the site, by section. On phones this is the only full map outside "Más". */
function SiteMap() {
  return (
    <nav
      aria-label="Todas las secciones"
      className="grid grid-cols-2 gap-[var(--space-xl)] sm:grid-cols-3 lg:grid-cols-6"
    >
      {[...SITE_SECTIONS, PORTFOLIO_SECTION].map((section) => (
        <div key={section.href}>
          <p className="font-medium text-foreground">{section.label}</p>
          <ul className="mt-[var(--space-xxs)]">
            {section.pages.map((page) => (
              <li key={page.href}>
                <Link
                  href={page.href}
                  className="inline-flex min-h-8 items-center hover:text-foreground hover:underline pointer-coarse:min-h-11"
                >
                  {page.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function SiteFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="mt-auto flex flex-col gap-[var(--space-xl)] border-t border-border pt-[var(--space-xl)] text-sm text-muted-foreground">
      <SiteMap />
      <div className="max-w-3xl leading-relaxed text-pretty">
        <div>{children}</div>
        <p className="mt-[var(--space-xs)]">
          Los precios pueden tener demora y nada de esto es una recomendación de
          inversión. Proyecto open source:{" "}
          <a
            href={siteConfig.githubRepo}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClassName}
          >
            colaborá en GitHub
          </a>
          .
        </p>
      </div>
    </footer>
  )
}

export { linkClassName as footerLinkClassName }
