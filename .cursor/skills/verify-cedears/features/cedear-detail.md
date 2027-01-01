# CEDEAR detail (ficha)

`/cedear/[ticker]` shows the price in pesos, whether it is fairly priced, an interactive chart, what moved the price, the three ways to buy it, a purchase calculator, key facts, similar CEDEARs, dividends, news and FAQs. JSON-LD: WebPage, BreadcrumbList and FAQ. There is no side sheet: the row opens the full ficha.

## Sub-features

- `detail-route` — 200 for a known ticker, 404 otherwise.
- `detail-breadcrumb` — `nav` **Breadcrumb**: Mercado / category / ticker.
- `detail-fair-price` — `components/cedear-fair-price.tsx` compares the implied CCL with the median of the 30 most traded. Within ±1% is fair; beyond 15% it says the ratio can't be trusted.
- `detail-chart` — `components/cedear-price-chart.tsx`: **Pesos / Dólares / CCL implícito** and **1M / 6M / 1A / 5A / Todo**; `role="img"` label holds first, last, minimum and maximum. Dólares and CCL need Yahoo history.
- `detail-calculator` — **Monto en pesos** returns whole CEDEARs, shares and the remainder.
- `detail-ways` — table with pesos, MEP (`D`) and cable (`C`) tickers.
- `detail-brl-underlying` — B3/BRL tickers show **Subyacente (BRL)** and must not include **vs teórico**; smoke uses `/cedear/B3SA3`.
- `detail-mobile-action-bar` — `< md`: fixed link **Agregar a mi cartera** → `/portfolio?agregar={ticker}`; records the ticker in recents.
- `detail-ticker-logo` — the initial stays visible when `/api/logo` fails.
- `detail-ratio` — facts/FAQ use `formatRatio` / direction-aware copy (`1:3` for inverted tickers such as ABEV).

## How to get to it (user POV)

- Tap a listing row or search suggestion on home, or open `/cedear/AAPL` (example).
- Breadcrumb **Mercado** returns to the listado.

## Driving it with Playwright

- Open `/cedear/AAPL`; H1 is the company name.
- Click **5A**; the chart label changes.
- Fill `getByLabel('Monto en pesos')` with `1234567`; the result says how many CEDEARs it buys.
- At 390 px, **Agregar a mi cartera** goes to `/portfolio?agregar=AAPL`.
- Optional: `/cedear/ABEV` shows ratio **1:3** and fair-value math consistent with one CEDEAR = three shares.

## Gotchas

- Yahoo blocks can be missing: the page hides the Dólares and CCL tabs, the price breakdown and dividends.
- Create Yahoo clients per request (`lib/yahoo-finance.ts`). A shared one hangs Workers requests; check with several `/cedear/*` requests in parallel against the built Worker.
- Visual order on mobile uses CSS `order`; reading order follows the HTML.
