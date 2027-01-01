# Site navigation (Secciones)

The header exposes primary routes under `nav` **Secciones** on desktop (`md+`). Below `md`, a fixed **bottom tab bar** (`nav` **Secciones principales**) holds Mercado, Explorar, Cartera, Dólar and **Más** (bottom sheet with grouped links and optional **Instalar la app**). Client navigations keep the current page visible until the next route commits; a thin progress indicator appears only when a transition takes longer than ~150ms.

## Sub-features

- `nav-links-desktop` — Mercado, Explorar, Calendario, Dólar, Aprender and **Mi cartera**, from `lib/site-sections.ts`. Every page belongs to one section, which gets `aria-current` (`/categoria/*` lights Explorar, `/cedear/*` lights Mercado); its sibling pages show in a sub-menu.
- `nav-tab-bar-mobile` — Mercado, Explorar, Cartera, Dólar and the **Más** button (`aria-label="Secciones principales"`).
- `nav-mas-sheet` — Sheet **Más** with the Calendario and Aprender pages, plus **Instalar la app** when available.
- `nav-bottom-offset` — `--bottom-nav-height` is `0px` on `md+`; on mobile it includes the tab bar and `safe-area-inset-bottom`. Main padding, Sonner toasts, detail **Agregar a mi cartera** bar, and portfolio sheets stack above it.
- `nav-touch-targets` — Desktop links use `min-h-11` (44px). Mobile tabs use `min-h-12` (48px item height inside the bar).
- `nav-prefetch` — Internal `Link` entries in desktop **Secciones** and mobile tabs use `prefetch={true}`. Inline body links to `/ratios` also prefetch.
- `nav-csv-no-prefetch` — **Descargar CSV** on `/ratios` and `/dividendos` is a plain `<a download>` so the router does not RSC-prefetch `/ratios.csv` or `/dividendos.csv`.
- `nav-pending-ui` — Active link uses `aria-current="page"`; clicked target gets `aria-busy` and optional **Cargando** sr-only via `useLinkStatus`.
- `nav-progress` — `NavigationProgress` listens for same-origin anchor clicks; after 150ms shows an accessible top bar (`role="progressbar"`, label **Cargando página**) until pathname commits or navigation idles.
- `nav-no-full-skeleton` — Layout no longer swaps the whole shell for `SiteLoading` on route change; previous page stays on screen during vinext transitions (`components/site-shell.tsx`).
- `nav-www-apex` — `www.cedears.com` permanently redirects to `https://cedears.com` (path + query preserved) with `Cache-Control: no-store`. Production gateway runs `buildWwwToApexRedirect` in `worker/index.ts` before `CachedVinext`; helpers: `lib/www-redirect.ts`, `lib/request-host.ts`, `lib/workers-cache-key.ts`. **Preview** hosts (`*.workers.dev`) keep redirects on the incoming host (`middlewareRedirectOrigin`); covered by `pnpm test` (`tests/middleware-redirect-origin.test.ts`), not the default local harness.
- `nav-pwa-sw` — Production registers `public/sw.js` (network-first HTML, offline banner, `/offline` fallback). Default dev harness does not assert SW lifecycle; use `pnpm test` (`tests/` for SW rules) or workers-mode manual checks.
- `nav-a11y-shell` — Skip link **Saltar al contenido** → `#main`. Exactly one landmark `<main id="main">`; `SiteNav` (header + mobile tab bar) sits **outside** `<main>` (`components/site-shell.tsx`). `#main` keeps `tabIndex={-1}` but shows a `focus-visible` outline after skip/focus. Under `prefers-reduced-motion: reduce`, `.skip-link` has `transition: none` (`app/globals.css`).

## How to get to it (user POV)

- **Desktop:** use links under **Secciones** in the header.
- **Mobile:** use the bottom tabs (**Mercado**, **Explorar**, **Cartera**, **Dólar**); tap **Más** for Calendario (Resultados, Dividendos) and Aprender (Cómo comprar, Comisiones, Datos y MCP).
- Click any section link to exercise client navigation (e.g. **Dólar** → `/dolar-mep`).

## Driving it with Playwright

Preconditions:

- `VERIFY_BASE_URL` serves the home table (no **Error al cargar los datos** on `/`).

- **Desktop landmarks.** Viewport ≥ 768px: `getByRole('navigation', { name: 'Secciones' })` visible.
- **Mobile landmarks.** Viewport 390×844: `getByRole('navigation', { name: 'Secciones principales' })` visible; `getByRole('button', { name: 'Más' })` opens dialog/sheet with heading **Más**.
- **Client nav.** From `/`, `getByRole('link', { name: 'Explorar' }).click()` → `/categorias`. No full-page skeleton flash.
- **Touch layout.** Harness clips `nav-desktop-768.png` (header) and `nav-mobile-390.png` (bottom tab bar) and asserts no horizontal overflow at 768px and 390px.
- **Active section (optional).** On `/categoria/tecnologia`, desktop **Explorar** is marked current. Covered by `tests/site-nav-categorias-wiring.test.ts`.
- **Skip link (optional a11y).** Tab to **Saltar al contenido**, activate, assert `#main` is focused and shows visible focus ring; `document.querySelectorAll('main')` length is 1.

## Gotchas

- Local `pnpm dev` rejects `Host: www.cedears.com` (403). Prove www behavior with `pnpm test` (`tests/www-apex-cache.test.ts`, `tests/worker-gateway.test.ts`) or production curls.
- Progress bar timing depends on network; do not require it on every click.
- **Más** sheet closes on navigation (including back/forward).
- Service worker and install prompts register only in production builds; `pnpm dev` will not show **Instalar la app** or offline cache behavior.
- Crawlers still receive the full desktop link list in SSR HTML (`nav` **Secciones**, visually hidden below `md`).