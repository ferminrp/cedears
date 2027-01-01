# Tools (DCA and rebalance)

Herramientas hosts calculators for dollar-cost averaging and portfolio rebalancing. In the five-section IA they sit under **Mi cartera** (`PORTFOLIO_SECTION` in `lib/site-sections.ts`): nav labels **Rebalanceo** and **Compra periódica**.

## Sub-features

- `tools-index` — `/herramientas` links to sub-tools.
- `tools-dca` — DCA calculator form accepts ARS monthly amount (`/herramientas/dca`, label **Compra periódica**).
- `tools-rebalance` — rebalance calculator loads with mode radio group (`/herramientas/rebalanceo`).

## How to get to it (user POV)

- Open **Mi cartera** (desktop) or **Cartera** (mobile tab), then the section sub-nav **Rebalanceo** / **Compra periódica** when on a cartera page.
- Or URL direct: `/herramientas`, `/herramientas/dca`, `/herramientas/rebalanceo`.

## Driving it with Playwright

Preconditions:

- Smoke routes for `/herramientas`, `/herramientas/dca`, `/herramientas/rebalanceo` return 200.

- **Index.** `page.goto(\`${VERIFY_BASE_URL}/herramientas\`)`. Links or cards lead to DCA and rebalance pages. Section nav **Mi cartera** is current.
- **DCA.** On `/herramientas/dca`, `getByRole('textbox', { name: 'Monto mensual a invertir en ARS' })` is visible. Fill a sample amount (e.g. `100000`) and confirm results region updates without console errors.
- **Rebalance.** On `/herramientas/rebalanceo`, `getByRole('radiogroup', { name: 'Modo de rebalanceo' })` is present.
- **Proof.** Screenshots `herramientas-dca.png` and `herramientas-rebalanceo.png`.

## Gotchas

- There is no top-level **Herramientas** item in **Secciones**; do not look for that label in the header.
- Calculators depend on selected CEDEAR rows; add at least one ticker via the picker before expecting allocation output.
- Logic-heavy paths are also covered by `pnpm test` (`tests/tools.test.ts`); UI proof still matters for labels and layout.
- On phones, DCA and rebalance reserve two lines of height for the **Suma de …** / allocation hint so typing a percentage does not shift controls below.
