# Home: market, search and listing

The home answers what the market did, lets people find a CEDEAR and lists the most traded ones. The first 25 rows are server rendered; the full list loads from **`GET /api/cedears-live`** (not the public `/cedears.json` export) when someone uses the search, a tab or a filter.

## Sub-features

- `home-search` — combobox **Buscar CEDEARs** (`components/site-search.tsx`): matches ticker, company, short name and themes, ignores accents, shows recents when empty and categories for a theme. **Enter** opens the first suggestion.
- `home-market` — `components/market-panel.tsx`: share of CEDEARs up and down, CCL and MEP references, traded amount, top movers. Hidden when quotes are missing.
- `home-listing` — `components/home-listing.tsx`: tabs **Más operados, Suben, Bajan, ETFs, Pagan dividendos, Nuevos, Todos**, **Filtrar** (market and category), **Exportar**, pins and **Ver los N**.
- `home-agenda` — **Lo que viene** with the next dividends and earnings; hidden when Yahoo gives nothing.
- `home-az-index` — `<details id="indice-az">`, collapsed, with a link to every ficha, including CEDEARs without price.

## Driving it with Playwright

Precondition: home HTML does **not** contain `Error al cargar los datos`.

- **Search.** `getByRole('combobox', { name: 'Buscar CEDEARs' }).fill('google')`; `getByRole('listbox')` shows GOOGL. Enter goes to `/cedear/GOOGL`.
- **Tabs.** Click `getByRole('button', { name: 'Suben' })`; the first `.listing-table tbody tr` shows a positive change.
- **Filters.** Click **Filtrar**, then combobox **Filtrar por categoría** and an option; **Quitar filtros** resets.
- **Index.** Click **Índice A–Z de CEDEARs** to expand it.

## Gotchas

- CEDEARs without price are not in the listing; they are in the A–Z index and have a ficha.
- `Vs. referencia` is empty when the implied CCL is more than 15% away from the reference: usually an outdated ratio or an old quote.
- `getCedears()` merges `data/cedears-additions.json` over the GitHub sheet (local rows win).
- UI must not render `$ NaN`.
