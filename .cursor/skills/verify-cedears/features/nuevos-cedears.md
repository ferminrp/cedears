# Nuevos CEDEARs (`/nuevos-cedears`)

Indexable page for recent BYMA listings: ticker, company, inferred listing date, ratio, and links to each ficha. Data comes from `data/nuevos-cedears-detected-at.json` (regenerated via `pnpm run generate:nuevos-cedears`); dates are approximate, not official BYMA comunicados. New rows also land in `data/cedears-additions.json` until `google-sheets-argento` carries them (Dec 2026 batch includes `QLD`, `SSO`, `B3SA3`, `RDOR3`, `EQTL3` with `detectedSince` 2026-12-09).

## Sub-features

- `nuevos-list` — grouped table by month (`components/nuevos-cedears-list.tsx`); **Nuevo** badge on recent tickers; links `Ver detalle de {ticker}`.
- `nuevos-inferred-note` — alert copy **Las fechas de alta son inferidas** above the list.
- `nuevos-alta-intro` — short explainer on what an **alta** means; links to `/como-comprar-cedears` and `/ratios`.
- `nuevos-archive` — when older months exist, **Ver el listado completo** expands archive groups (`nuevos-cedears-older-heading`).
- `nuevos-faq` — `CedearFaqs` + FAQPage JSON-LD (`NUEVOS_CEDEARS_FAQ` in `lib/nuevos-cedears.ts`).
- `nuevos-discovery` — **Mercado** sub-nav **Nuevos** (visible on Mercado pages other than `/` and `/cedear/*`); home/footer links; sitemap + `llms.txt`. Not in the mobile **Más** sheet (Más only lists Calendario and Aprender).

## How to get to it (user POV)

- Open `/nuevos-cedears`, follow a home/footer link, or open any Mercado page with the sub-nav (p. ej. `/ratios`) and tap **Nuevos**.
- H1 **Nuevos CEDEARs en BYMA**.
- Tap a ticker row to open `/cedear/[ticker]`.

## Driving it with Playwright

Preconditions:

- `VERIFY_BASE_URL` serves `/nuevos-cedears` with HTTP 200 (no dependency on Yahoo).
- Static JSON bundle ships with the repo; table should show at least one row in normal CI/dev.

- **Land and heading.** `page.goto(\`${VERIFY_BASE_URL}/nuevos-cedears\`)`. `getByRole('heading', { level: 1, name: 'Nuevos CEDEARs en BYMA' })`.
- **Inferred dates.** `getByText(/fechas de alta son inferidas/i)` visible.
- **Detail link.** At least one `getByRole('link', { name: /Ver detalle de / })`.
- **Overflow.** Harness captures `nuevos-cedears-390.png` and `nuevos-cedears-1440.png` with horizontal-overflow checks.

## Gotchas

- Listing dates are inferred from git history of the public sheet; bulk backfill days (>15 tickers same day) are excluded in the generator.
- Initial view caps recent months/rows; archive UI appears only when `buildNuevosCedearsPageModel` has older groups.
- ISR `revalidate = 86400`; local dev still serves live data from the committed JSON bundle.