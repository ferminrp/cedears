# Data exports and feeds

Machine-readable CEDEAR data is exposed for agents and spreadsheets without using the interactive table.

## Sub-features

- `export-csv` — `/cedears.csv` downloadable dataset.
- `export-md` — `/cedears.md` markdown table.
- `export-json` — `/cedears.json` base metadata array (merged upstream sheet + `data/cedears-additions.json` until both match).
- `export-dividendos-csv` — `/dividendos.csv` dividend calendar export (see [dividendos.md](./dividendos.md)).
- `sitemap` — `/sitemap.xml` lists canonical URLs with per-entry `<lastmod>` (data feed, git mtime, or route helpers in `lib/sitemap-lastmod`). Unknown category slugs are omitted (only resolvable tags).
- `mcp-tools-list` — `POST /mcp` JSON-RPC `tools/list` returns 200 with tool `list_cedears` (harness smoke). Browser docs and Accept negotiation live in [mcp-docs.md](./mcp-docs.md).
- `mcp-registry-manifest` — root `server.json` (`io.github.ferminrp/cedears`) validated in `pnpm test` via `tests/server-json.test.ts` (schema fetch; no publish step in CI).

## How to get to it (user POV)

- Browser or `curl` directly to `/cedears.csv`, `/cedears.md`, `/cedears.json`, `/sitemap.xml`.
- From home, use table export actions for a filtered Markdown/CSV subset (see [home-list.md](./home-list.md)).

## Driving it with Playwright

Preconditions:

- `VERIFY_BASE_URL` is set; no browser required for HTTP-only checks.

- **CSV.** `curl -sfI "$VERIFY_BASE_URL/cedears.csv"` → 200, `content-type` contains `text/csv`. Body starts with a header row containing `Cedears` or equivalent column from the sheet.
- **Markdown.** `GET /cedears.md` → 200, body contains markdown table pipes `|`.
- **JSON.** `GET /cedears.json` → 200, parse as array length ≥ 1 when GitHub source is up.
- **Sitemap.** `GET /sitemap.xml` → 200, XML contains `<url>` entries and `<lastmod>` on indexable routes (`/ratios`, `/dividendos`, `/mcp` among others). Response includes `CDN-Cache-Control: public, max-age=3600, stale-while-revalidate=86400` (set in `middleware.ts`; harness asserts in `smokeMcp`). `/portfolio` is not listed; `/ratios.csv` is not listed (CSV is linked from `/ratios` only).
- **MCP.** `POST /mcp` with body `{"jsonrpc":"2.0","id":"verify","method":"tools/list","params":{}}` → 200; `result.tools` includes `list_cedears`. Row shape uses **Precio suby.** / **Moneda subyacente** (BRL B3 rows may ship `Precio US` null when fair-USD math does not apply); covered in `tests/mcp.test.ts`.

The helper script `scripts/verify-cedears.mjs` records these in `smoke.json` (including unknown category 404 and valid `/categoria/tecnologia` 200).

## Gotchas

- When GitHub data is down, JSON may return 500 with `{ "error": "Error al cargar los datos" }`; treat as environment failure, not a passing export check.
- `NEXT_PUBLIC_SITE_URL` / wrangler `vars` set absolute `<loc>` values; production uses `https://cedears.com`. Canonical tags in HTML follow the same origin (see harness `canonical-smoke.json`).
- **Ratio encoding (#134):** JSON, Markdown and MCP keep direction-aware strings (`20` or `1:3`). CSV exports (`/cedears.csv`, `/ratios.csv`, filtered home CSV) use `ratioCsvValue` — a plain CEDEARs-per-share number (`0.333333` for `1:3`) so spreadsheets do not treat `1:3` as a time. Consumers that parse Ratio as a number must handle both shapes.
