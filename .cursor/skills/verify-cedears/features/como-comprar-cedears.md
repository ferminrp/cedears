# Cómo comprar CEDEARs (`/como-comprar-cedears`)

Beginner SEO guide: qué es un CEDEAR, ratio, ALyC steps, costos, impuestos, and dividendos in Argentina. Long-form Article + HowTo + FAQPage JSON-LD; sticky `GuideToc` on desktop.

## Sub-features

- `comprar-toc` — `GuideToc` (`components/guide-toc.tsx`) with section anchors; Playwright coverage in `tests/guide-toc.playwright.mjs`.
- `comprar-steps` — numbered **Cómo comprar** steps (`COMO_COMPRAR_STEPS`).
- `comprar-ratio-costos` — dedicated sections linking to `/ratios` and broker-neutral copy.
- `comprar-faq` — `CedearFaqs` + FAQPage JSON-LD (`COMO_COMPRAR_FAQ`).
- `comprar-cta` — `BrokerCtaSlot` and footer links back to listado, categorías, nuevos.
- `comprar-discovery` — links from home intro, `/nuevos-cedears`, CEDEAR detail pages; sitemap + `llms.txt`.

## How to get to it (user POV)

- Desktop: **Aprender → Cómo comprar**; mobile: **Más → Cómo comprar**.
- Or open `/como-comprar-cedears` / links from home or nuevos intro.
- H1 **Cómo comprar CEDEARs en Argentina**.
- Use the table of contents (desktop) or scroll sections on mobile.

## Driving it with Playwright

Preconditions:

- `VERIFY_BASE_URL` serves `/como-comprar-cedears` with HTTP 200 (static content; no Yahoo/GitHub requirement beyond normal shell).

- **Land and heading.** `page.goto(\`${VERIFY_BASE_URL}/como-comprar-cedears\`)`. `getByRole('heading', { level: 1, name: 'Cómo comprar CEDEARs en Argentina' })`.
- **TOC landmark.** Desktop width ≥768: `getByRole('navigation')` or TOC controls from `GuideToc` (see `tests/guide-toc.playwright.mjs` for highlight behavior).
- **Internal links.** `getByRole('link', { name: /ratios/i })` or href `/ratios` present in body.
- **Overflow.** Harness captures `como-comprar-cedears-390.png` and `como-comprar-cedears-1440.png`.

## Gotchas

- Broker CTA is a slot component; copy may change without altering verification selectors.
- `revalidate = 86400`; metadata canonical targets production `https://cedears.com/como-comprar-cedears` even on local dev (see canonical smoke).
- Filtered query variants are not part of this guide; only the bare path is in sitemap.