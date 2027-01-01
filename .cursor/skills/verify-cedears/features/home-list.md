# Home: market, search and listing

The home answers what the market did, lets people find a CEDEAR and lists the most traded ones. The first 25 rows are server rendered (sorted by **monto operado** = `price × volume`, `compareCedearsByTradedValueDesc` in `lib/home-page.ts`); the full list loads from **`GET /api/cedears-live`** (not the public `/cedears.json` export) when someone uses the search, a tab or a filter.

## Sub-features

- `home-search` — combobox **Buscar CEDEARs** (`components/site-search.tsx` + `lib/cedear-search.ts`): matches ticker, company, short name, tags and aliases (p. ej. “google” → GOOGL, “petroleo” → USO), ignores accents, ranks exact ticker first, shows recents when empty and categories for a theme. **Enter** opens the first suggestion.
- `home-market` — `components/market-panel.tsx`: share of CEDEARs up and down, CCL and MEP references, traded amount, top movers. Hidden when quotes are missing.
- `home-listing` — `components/home-listing.tsx`: tabs **Más operados, Suben, Bajan, ETFs, Pagan dividendos, Nuevos, Todos**, **Filtrar** (market and category), **Exportar**, pins and **Ver los N**. Ratio column uses `formatRatio` (`60:1`, `1:3`).
- `home-agenda` — **Lo que viene** with the next dividends and earnings; hidden when Yahoo gives nothing.
- `home-az-index` — `<details id="indice-az">`, collapsed, with a link to every ficha, including CEDEARs without price.

## How to get to it (user POV)

- Open `/` (Mercado → Listado). Brand mark **cedears.com** in the header.
- Use the hero search, market panel, listing tabs/filters, or expand **Índice A–Z de CEDEARs**.

## Driving it with Playwright

Precondition: home HTML does **not** contain `Error al cargar los datos`.

- **Search.** `getByRole('combobox', { name: 'Buscar CEDEARs' }).fill('google')`; `getByRole('listbox')` shows GOOGL. Enter goes to `/cedear/GOOGL`. Optional aliases: `facebook` → META, `petroleo` → USO (`tests/cedear-search.test.ts`).
- **Tabs.** Click `getByRole('button', { name: 'Suben' })`; the first `.listing-table tbody tr` shows a positive change.
- **Filters.** Click **Filtrar**, then combobox **Filtrar por categoría** and an option; **Quitar filtros** resets.
- **Index.** Click **Índice A–Z de CEDEARs** to expand it.
- **Order (optional).** With live data, **Más operados** ranks by pesos traded, not unit volume (`tests/home-page.test.ts`).

## Gotchas

- CEDEARs without price are not in the listing; they are in the A–Z index and have a ficha.
- `Vs. referencia` is empty when the implied CCL is more than 15% away from the reference: usually an outdated ratio or an old quote.
- `getCedears()` merges `data/cedears-additions.json` over the GitHub sheet (local rows win).
- UI must not render `$ NaN`.
