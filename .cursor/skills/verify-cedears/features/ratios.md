# Ratios page

Tabla de ratios, calculadora CEDEARs ↔ acciones y export CSV en `/ratios`.

## Sub-features

- `ratios-table` — listado ordenable (ticker, empresa, ratio, precio ARS).
- `ratio-calculator` — conversión y precio teórico al CCL promedio.
- `ratios-csv` — descarga `/ratios.csv` vía `<a download>` (no prefetch RSC del CSV; ver [site-nav.md](./site-nav.md)).

## How to get to it (user POV)

- Nav **Ratios**, enlace en home (“Ver tabla de ratios y calculadora”), enlace en ficha CEDEAR, o URL directa `/ratios`.

## Driving it with Playwright

- `GET /ratios` → 200, H1 contiene `Ratios de conversión`.
- `GET /ratios.csv` → 200, `text/csv`, header `Ticker,Empresa,Ratio,Precio ARS`.
- Desktop 1440×900 y mobile 390×844 screenshots sin scroll horizontal en viewport.

## Gotchas

- CCL teórico depende de `summarizeImplicitDollar(..., "cable")`; sin datos cable, la calculadora ARS teórica muestra “—”.
- Precio teórico en USD / prima vs CCL se omite para subyacentes que no cotizan en USD (`supportsUsdFairValueMetrics`); p. ej. CEDEARs B3 en BRL.
- H1 fijo sin fecha; la fecha de precios va en `<time>` en la intro. El `<title>` es fijo sin fecha de actualización.
- Tabla con buscador sticky en mobile, columna Subyacente, y todos los CEDEARs (precio «—» si falta). En mobile, el nombre de empresa va en una sola línea (`truncate`) bajo el ticker para evitar que la fila crezca al cargar la webfont.
