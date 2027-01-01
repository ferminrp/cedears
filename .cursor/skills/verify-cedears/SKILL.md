---
name: verify-cedears
description: Launch cedears locally, run HTTP smoke checks, and capture desktop/mobile screenshots. Use after UI or routing changes, before shipping Workers builds, or when proving the CEDEAR list and tools still work end to end.
---

# Verify cedears

CEDEARs Argentina is a vinext (Vite + React 19) site on **http://localhost:3000** by default. Verification drives the **web UI** and **public HTTP routes** (CSV/JSON/sitemap). It needs outbound network access to GitHub (`raw.githubusercontent.com`) for the live CEDEAR table; without it the home page shows **Error al cargar los datos** and UI table checks are limited.

## Launch

**Preferred (fast, for agents):**

```bash
pnpm install
pnpm dev --port "${VERIFY_PORT:-3010}" --host 127.0.0.1
```

Ready when `curl -sf "http://127.0.0.1:${VERIFY_PORT:-3010}/"` returns HTTP 200 and HTML containing `Listado de CEDEARs en Argentina`.

**Production-like (Workers / wrangler):**

```bash
pnpm install
pnpm build
pnpm start
```

Wrangler prints a local URL (often `http://127.0.0.1:8787`). Use that as `VERIFY_BASE_URL` for doctor and smoke. The bundled worker uses `worker/index.ts` as the default entry (cache off): it answers www with a 301 before any Workers Cache lookup, then delegates apex HTML to the `CachedVinext` export with `cachePartition: apex` (`wrangler.jsonc` `exports`). The default harness does not assert www→apex redirects (localhost hostname); see [features/site-nav.md](./features/site-nav.md#gotchas) and `pnpm test` below. Cloudflare Workers Builds preview deployments use `preview_urls: true` in `wrangler.jsonc` (branch preview links in the dashboard; not exercised by the default local harness).

**Isolation:** concurrent verify runs must not share a port. Set `VERIFY_PORT` (dev) or pass `--port` to the helper. Do not attach to a dev server the user already uses on 3000 unless they set `VERIFY_BASE_URL`.

**Teardown:** if you started the server yourself, stop that process by PID. Do not `pkill` by name. The helper script kills only the child it spawned.

## Doctor

Read-only gate before driving features:

```bash
VERIFY_BASE_URL="http://127.0.0.1:3010" node scripts/verify-cedears.mjs --base-url "$VERIFY_BASE_URL" --no-screenshots
```

Or run only the doctor phase manually:

1. `GET $VERIFY_BASE_URL/` → 200, title text in HTML.
2. `GET $VERIFY_BASE_URL/cedears.json` → 200 and a non-empty JSON array when GitHub data is reachable.
3. `GET $VERIFY_BASE_URL/api/cedears-live` → 200 and a non-empty JSON array (quoted list used by search/filters on the home page).
4. If home HTML contains `Error al cargar los datos`, stop and fix network or retry later; do not treat an empty table as success.

The full helper runs doctor internally before smoke.

## Drive

**One-shot harness (launch + doctor + smoke + screenshots):**

```bash
node scripts/verify-cedears.mjs --mode dev --port 3010 --artifact-dir /opt/cursor/artifacts/verify-cedears-run
```

Against an existing server:

```bash
VERIFY_BASE_URL=http://127.0.0.1:3000 node scripts/verify-cedears.mjs \
  --base-url "$VERIFY_BASE_URL" \
  --artifact-dir /opt/cursor/artifacts/verify-cedears-run
```

Workers mode (build + `pnpm start`):

```bash
node scripts/verify-cedears.mjs --mode workers --port 8787 --artifact-dir /opt/cursor/artifacts/verify-cedears-workers
```

**Feature recipes:** read [features/README.md](./features/README.md) and the linked feature file before interactive checks. Prefer Playwright (bundled via `playwright` devDependency) with ARIA roles:

- Search: `getByRole('combobox', { name: 'Buscar CEDEARs' })` (sugerencias en `getByRole('listbox')`
- Market filter: `getByRole('combobox', { name: 'Filtrar por mercado' })` after clicking **Filtrar**
- Cedear row link: `locator('.listing-table tbody a[href^="/cedear/"]')`
- Main nav: desktop `getByRole('navigation', { name: 'Secciones' })`; mobile `getByRole('navigation', { name: 'Secciones principales' })` — see [features/site-nav.md](./features/site-nav.md).

**Unit tests (logic only, no browser):**

```bash
pnpm test
```

Covers `lib/` tools plus registry, MCP, Workers edge, nav, category copy, and analytics tests: `tests/server-json.test.ts` (root `server.json` vs MCP Registry schema), `tests/mcp.test.ts` (`prefersMcpDocsHtml`), `tests/mcp-docs-metadata.test.ts` (well-known `icons`, Twitter metadata), `tests/middleware-redirect-origin.test.ts` (preview vs apex redirect origins), `tests/dividends-cache.test.ts` (failed dividend loads are not cached), `tests/www-apex-cache.test.ts` and `tests/worker-gateway.test.ts` (www→apex redirect + Workers Cache host partitioning), `tests/site-nav-active.test.ts` and `tests/site-nav-categorias-wiring.test.ts` (**Explorar** active on `/categoria/*`), `tests/category-content.test.ts` and `tests/categoria-page-hero-date.test.ts` (guide link + hero “actualizado” label from live fetch time), `tests/cedear-faqs-summary.test.ts` (FAQ row touch targets), `tests/cedear-additions.test.ts` (`mergeCedearBases` + `data/cedears-additions.json`), `tests/cedear-underlying.test.ts` (BRL/B3 quote currency + `supportsUsdFairValueMetrics`), `tests/ratio-direction.test.ts` (`formatRatio` / inverted `1:N` / CSV numeric), `tests/cedear-search.test.ts` (aliases and accent-insensitive rank), `tests/home-page.test.ts` (monto operado sort), `tests/market.test.ts` and `tests/price-history.test.ts` (home market + chart series), `tests/yahoo-finance.test.ts` (per-request Yahoo client), `tests/analytics.test.ts` (`search_ticker` normalization/dedupe). E2E Playwright lives in `tests/*.playwright.mjs` (not run by default `pnpm test`).

**Build check (no server):**

```bash
pnpm build
```

Do not use `pnpm lint` as a gate (eslint is not installed in this repo).

## Evidence

Default artifact directory: `.verify-artifacts/<run-id>/` or pass `--artifact-dir`.

| Artifact | Proves |
| --- | --- |
| `doctor.txt` | Instance healthy, JSON feed reachable |
| `smoke.json` | Key routes return expected status (includes `GET /api/cedears-live`, unknown category 404, `/categoria/tecnologia` 200, `/nuevos-cedears`, `/como-comprar-cedears`, `GET /cedear/B3SA3` omits USD fair-value rows, `POST /mcp` `tools/list`, `smokeMcp` Accept negotiation + `/.well-known/mcp.json` icons, sitemap `CDN-Cache-Control` declared in `next.config.mjs` `headers()` (vinext 1.x may omit it on the live response), filtered `/dividendos` robots) |
| `canonical-smoke.json` | Absolute `rel=canonical` in initial `<head>` for home, categorías, sample CEDEAR, tecnología, `/nuevos-cedears`, `/como-comprar-cedears`, and `/mcp` — expected URLs use production origin `https://cedears.com` (+ path), not the local `VERIFY_BASE_URL` |
| `home-desktop.png` | Home renders on desktop |
| `home-1440.png` | Home at 1440×900 without horizontal overflow |
| `home-390.png` | Home at 390×844 without horizontal overflow |
| `nav-desktop-768.png` | Header bar clip at 768px width (touch targets / layout) |
| `nav-mobile-390.png` | Bottom tab bar clip at 390px width |
| `home-mobile.png` | Home renders on mobile (iPhone 13 profile) |
| `home-search-desktop.png` | Search interaction filters the list (when data loaded) |
| `ratios-desktop-1440.png` | `/ratios` desktop layout |
| `ratios-mobile-390.png` | `/ratios` mobile layout |
| `ratios-mobile-390-scrolled.png` | `/ratios` sticky header after scroll |
| `categoria-tecnologia-390.png` | `/categoria/tecnologia` mobile layout |
| `categoria-tecnologia-390-scrolled.png` | Category sticky search + thead after scroll (mobile) |
| `categoria-tecnologia-1440.png` | Category theme table desktop |
| `categoria-tecnologia-1440-scrolled.png` | Category sticky behavior desktop scroll |
| `dividendos-desktop-1440.png` | `/dividendos` desktop (Yahoo-backed table) |
| `dividendos-tablet-1024.png` | `/dividendos` at 1024px width |
| `dividendos-tablet-768.png` | `/dividendos` at 768px width |
| `dividendos-mobile-390.png` | `/dividendos` mobile layout + geometry checks |
| `dividendos-mobile-375.png` | `/dividendos` at 375px width |
| `dividendos-mobile-390-frecuencia.png` | `/dividendos?frecuencia=mensual` mobile |
| `dividendos-mobile-390-sin-resultados.png` | Empty search result state on mobile |
| `mcp-390.png` | MCP docs at 390px (overflow + touch targets) |
| `mcp-768.png` | MCP docs at 768px |
| `mcp-1024.png` | MCP docs at 1024px |
| `mcp-1440.png` | MCP docs at 1440px |
| `mcp-1440-dark.png` | MCP docs at 1440px in dark color scheme |
| `nuevos-cedears-390.png` | `/nuevos-cedears` mobile layout |
| `nuevos-cedears-1440.png` | `/nuevos-cedears` desktop layout |
| `como-comprar-cedears-390.png` | `/como-comprar-cedears` mobile layout |
| `como-comprar-cedears-1440.png` | `/como-comprar-cedears` desktop layout |
| `summary.json` | Run metadata and pass/fail |
| `server.log` | Dev/workers stdout when the helper launched the server |

Proof standards:

- Exercise user-visible paths (navigation, search), not internal imports.
- Capture action **and** resulting state (search screenshot after typing).
- For mutations (portfolio CSV, DCA inputs), re-read the UI after the action.
- Copy final artifacts under `/opt/cursor/artifacts/` for cloud-agent walkthroughs; cleanup must not delete them.

## Cleanup

After a manual launch, stop the dev or wrangler process you started (SIGTERM on its PID).

The helper script stops only its spawned child process **group** on exit (so orphaned vinext dev servers do not linger). It always exits with status 0 or 1. It does **not** remove `--artifact-dir`. Remove `.verify-artifacts/` only when you no longer need local proofs.

**Canonical smoke:** compares `<link rel="canonical">` to `https://cedears.com` + path (override with `VERIFY_CANONICAL_ORIGIN`). Local dev still serves production canonicals via wrangler `vars`; the harness does not expect the dev server origin in canonical tags.

## Helpers

| Command | Purpose |
| --- | --- |
| `node scripts/verify-cedears.mjs` | Full verify with optional launch |
| `node scripts/verify-cedears.mjs --help` | Flags and env vars |
| `pnpm test` | Node test runner for `lib/` tools |
| `pnpm build` | Production bundle (required before `pnpm start`) |

First Playwright run on a fresh machine:

```bash
pnpm exec playwright install chromium
```

## Maintenance

When routes, nav labels, or ARIA names change, update the matching file under [features/](./features/) and re-run this skill. For a full map audit, use `/maintain-verification-skill` from pstack.
