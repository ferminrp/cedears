# Ratios page

Tabla de ratios, calculadora CEDEARs ↔ acciones y export CSV en `/ratios`. Ratios display as `N:1` or `1:N` via `formatRatio` (`lib/cedears.ts`); 16 inverted upstream values are corrected in `lib/ratio-corrections.ts`.

## Sub-features

- `ratios-table` — listado ordenable (ticker, empresa, ratio formateado, precio ARS) con buscador sticky en mobile.
- `ratio-calculator` — conversión y precio teórico al CCL promedio (direction-aware via `parseRatio`).
- `ratios-csv` — descarga `/ratios.csv` vía `<a download>` (no prefetch RSC del CSV; ver [site-nav.md](./site-nav.md)). Columna Ratio es número de CEDEARs por acción (`ratioCsvValue`), p. ej. `0.333333` para `1:3`.

## How to get to it (user POV)

- Desktop/mobile: open **Mercado** then sub-nav **Ratios**, or URL directa `/ratios`.
- Enlace en ficha CEDEAR o footer cuando aplique.

## Driving it with Playwright

- `GET /ratios` → 200, H1 contiene `Ratios de conversión`.
- `GET /ratios.csv` → 200, `text/csv`, header `Ticker,Empresa,Ratio,Precio ARS`; body uses numeric ratios (ABEV row has `0.333333`, not `1:3`).
- Optional UI: table cell for ABEV shows `1:3` (not `3` or `3:1`). Covered in `pnpm test` (`tests/ratio-direction.test.ts`).
- Desktop 1440×900 y mobile 390×844 screenshots sin scroll horizontal en viewport.

## Gotchas

- CCL teórico depende de `summarizeImplicitDollar(..., "cable")`; sin datos cable, la calculadora ARS teórica muestra “—”.
- Precio teórico en USD / prima vs CCL se omite para subyacentes que no cotizan en USD (`supportsUsdFairValueMetrics`); p. ej. CEDEARs B3 en BRL.
- H1 fijo sin fecha; la fecha de precios va en `<time>` en la intro. El `<title>` es fijo sin fecha de actualización.
- Tabla con buscador sticky en mobile, columna Subyacente, y todos los CEDEARs (precio «—» si falta). En mobile, el nombre de empresa va en una sola línea (`truncate`) bajo el ticker para evitar que la fila crezca al cargar la webfont.
- JSON/Markdown/MCP keep the display string (`1:3`); only CSV flattens to a number so spreadsheets do not parse `1:3` as a time. See [data-exports.md](./data-exports.md).
