---
version: alpha
name: CEDEARs Argentina
description: Sistema visual de cedears.com. Timeless Grotesk, tinta azulada sobre blanco y un azul para lo interactivo. Verde y rojo solo para variaciones.
colors:
  primary: "#0c1424"
  on-primary: "#ffffff"
  secondary: "#f3f5f9"
  on-secondary: "#0c1424"
  tertiary: "#566072"
  on-tertiary: "#ffffff"
  neutral: "#f3f5f9"
  background: "#ffffff"
  on-background: "#0c1424"
  surface: "#ffffff"
  on-surface: "#0c1424"
  surface-muted: "#f3f5f9"
  on-surface-muted: "#566072"
  callout: "#f3f5f9"
  on-callout: "#0c1424"
  border: "#dfe3ea"
  input: "#dfe3ea"
  ring: "#1746d1"
  destructive: "#c22a34"
  on-destructive: "#ffffff"
  positive: "#0a7a55"
  negative: "#c22a34"
  accent: "#1746d1"
  dark-background: "#0b0f17"
  dark-on-background: "#ffffff"
  dark-surface: "#1c2026"
  dark-on-surface: "#ffffff"
  dark-callout: "#272b31"
  dark-on-callout: "#ffffff"
  dark-border: "#393e43"
  dark-positive: "#3fbf8f"
  dark-negative: "#ff7b82"
typography:
  headline-lg:
    fontFamily: "Timeless Grotesk"
    fontSize: 48px
    fontWeight: 600
    lineHeight: 52px
    letterSpacing: 0
  headline-md:
    fontFamily: "Timeless Grotesk"
    fontSize: 34px
    fontWeight: 600
    lineHeight: 40px
    letterSpacing: 0
  headline-sm:
    fontFamily: "Timeless Grotesk"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0
  title-md:
    fontFamily: "Timeless Grotesk"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
  body-md:
    fontFamily: "Timeless Grotesk"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-sm:
    fontFamily: "Timeless Grotesk"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  label-md:
    fontFamily: "Timeless Grotesk"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  label-sm:
    fontFamily: "Timeless Grotesk"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  numeric:
    fontFamily: "Timeless Grotesk"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
rounded:
  sm: 5px
  md: 9px
  lg: 13px
  xl: 22px
  full: 9999px
spacing:
  xs: 6px
  sm: 8px
  md: 11px
  lg: 17px
  xl: 22px
  "2xl": 34px
  gutter: 17px
  margin: 17px
  section: 34px
  content-max: 72rem
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    height: auto
    padding: 8px 17px
  button-primary-hover:
    backgroundColor: "{colors.primary}"
    shadow: "0px 2px 4px 0px #00000000"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-background}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    height: 32px
    padding: 10px
  button-outline-hover:
    backgroundColor: "{colors.surface-muted}"
  button-ghost:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-background}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    height: 32px
  button-ghost-hover:
    backgroundColor: "{colors.surface-muted}"
  button-destructive:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.destructive}"
    typography: "{typography.label-md}"
    rounded: "{rounded.lg}"
    height: 32px
  nav-link:
    backgroundColor: "{colors.background}"
    textColor: "{colors.tertiary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 12px
  nav-link-active:
    backgroundColor: "{colors.on-background}"
    textColor: "{colors.neutral}"
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    height: 32px
    padding: 10px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.xl}"
    padding: 16px
  card-tool:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: 20px
  badge-default:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    height: 20px
    padding: 8px
  badge-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    height: 20px
    padding: 8px
  badge-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    height: 20px
    padding: 8px
  alert-destructive:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.destructive}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 10px
  callout:
    backgroundColor: "{colors.callout}"
    textColor: "{colors.on-callout}"
    typography: "{typography.body-md}"
    rounded: "{rounded.lg}"
    padding: 10px
  table-container:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
  table-header:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    height: 40px
  table-row-hover:
    backgroundColor: "{colors.secondary}"
  pct-positive:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.positive}"
    typography: "{typography.numeric}"
  pct-negative:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.negative}"
    typography: "{typography.numeric}"
  dark-shell:
    backgroundColor: "{colors.dark-background}"
    textColor: "{colors.dark-on-background}"
  dark-card:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-on-surface}"
  dark-pct-positive:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-positive}"
    typography: "{typography.numeric}"
  dark-pct-negative:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-negative}"
    typography: "{typography.numeric}"
  icon-well:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    size: 40px
---

## Overview

**cedears.com** responde dos preguntas: qué CEDEARs hay y si están a precio justo. El dato va primero, en lenguaje llano, y cada número lleva una lectura al lado ("Está a precio justo", "Tenés dólares en el país").

Copy y UI en **español argentino (es-AR)**. Implementación de referencia: variables CSS en `app/globals.css`, primitives en `components/ui/*`, secciones del sitio en `lib/site-sections.ts`.

## Colors

Tinta azulada sobre blanco, un gris azulado para superficies y un solo azul. En oscuro se invierten sobre `#0b0f17`.

- **Primary / foreground (#0c1424):** texto, botón principal, chip activo.
- **Muted-foreground (#566072):** metadatos, encabezados de tabla, notas.
- **Muted / callout (#f3f5f9):** paneles de resumen, campo de búsqueda del menú, chips.
- **Border (#dfe3ea):** líneas de 1px entre filas y secciones.
- **Accent / ring (#1746d1, oscuro #7f9dff):** links de acción, foco y la línea del gráfico. No usarlo como fondo decorativo.
- **Positive / negative (#0a7a55 y #c22a34, oscuro #3fbf8f y #ff7b82):** solo variaciones de precio, siempre con flecha y texto para lector de pantalla (`PriceChange`). El rojo no es color de marca.

Usar los tokens de `:root` y `.dark`; no escribir hex en componentes.

## Typography

Una familia: **Timeless Grotesk** en 400, 500 y 600 (archivos en `public/fonts/timeless/`). Escala: 12, 14, 16, 22, 34 y 48 px.

- **H1 de la home:** 34 px en teléfono, 48 px desde `md`. **Secciones:** 22 px semibold.
- **Cuerpo y tablas:** 14 px. **Notas y encabezados de tabla:** 12 px, nunca menos.
- **Números:** `tabular-nums` y alineados a la derecha en tablas, con `Intl.NumberFormat("es-AR")`. `font-mono` apunta a la misma familia; la monoespaciada real queda para `code` y `pre`.

## Layout

Ancho máximo `max-w-6xl` (72rem) con `.site-container`. `components/site-shell.tsx` pone el menú, `<main>` y el footer: las páginas no los repiten.

- **Menú:** Mercado, Explorar, Calendario, Dólar y Aprender, más "Mi cartera". Una página nueva se agrega en `lib/site-sections.ts`, y de ahí salen el menú, el submenú, la hoja "Más" y el footer.
- **Home:** título, buscador, estado del mercado, listado, agenda e índice A–Z.
- **Ficha:** dos columnas desde `lg` (contenido y 20rem). En teléfono es una sola columna y se reordena con `order-*`.
- **Tablas:** sin caja; filas separadas por líneas. En teléfono se ocultan columnas secundarias, no se achica el texto.

## Elevation & Depth

La jerarquía sale de tamaño, espacio y líneas. Un panel `bg-muted` por zona, para el resumen que se lee primero. Sombra solo en lo que flota: menús, selects, sugerencias del buscador y hojas.

## Shapes

Radio base `--radius: 0.625rem` (10px), con escala Tailwind derivada (`rounded-sm` … `rounded-xl`).

- Controles (botón, input, select, alert): `rounded-lg`.
- Cards: `rounded-xl`.
- Nav links y icon wells: `rounded-md`.
- Badges: `rounded-4xl` / full pill.
- Evitar `rounded-full` en botones y cards; reservarlo a badges y avatares.

## Components

Stack: **shadcn/ui (base-nova) + Base UI + Lucide**. Preferí los primitives de `components/ui` antes de inventar controles nuevos.

- **Buttons:** Compactos (`h-8` default). Variantes `default` | `outline` | `secondary` | `ghost` | `destructive` | `link`. CTA principal = tinta oscura, no azul.
- **Nav:** Desktop = cinco secciones con subrayado de 2px en la activa y "Mi cartera" a la derecha. Mobile (< md) = barra fija abajo (Mercado, Explorar, Cartera, Dólar, Más); "Más" abre un `Sheet` inferior. `--bottom-nav-height` (0px en md+) incluye el safe area: otras barras fijas abajo usan `bottom: var(--bottom-nav-height, 0px)`.
- **Inputs / selects:** Alto 32px, `bg-card`, borde `input`, focus ring. Search con icono Lucide absoluto a la izquierda (`pl-9`).
- **Tables:** `.listing-table`: encabezado de 12px en gris, filas con línea inferior, números alineados a la derecha.
- **Cards / tool tiles:** Borde + `bg-card`; tiles de herramientas con icono en pozo `bg-muted` `rounded-md`.
- **Badges:** Altura fija `h-5`, pill, variantes default/secondary/outline/destructive.
- **Alerts:** `rounded-lg border`; destructive coloreada en texto, no en fondo saturado.
- **Callouts:** `Alert variant="callout"` para mensajes informativos sobre el fondo de página (p. ej. “Sí, existe CEDEAR de …”). Fondo `bg-callout`, borde `border-border/60`, icono `text-muted-foreground`, cuerpo `text-callout-foreground`. No mezclar con cards ni con alerts de error (`destructive`).
- **Empty states:** `Empty` centrado dentro de contenedor `rounded-lg border`.
- **Toasts:** Sonner (`Toaster` en layout).
- **Sheets:** menú "Más" y edición de cartera. El detalle de un CEDEAR es siempre su página `/cedear/[ticker]`.

## Do's and Don'ts

- Do reutilizar el shell (`.site-container`, menú y footer) en páginas nuevas.
- Do dar 44px de alto a lo que se toca en teléfono.
- Do usar `tabular-nums` para cualquier cifra comparable.
- Do respetar light/dark vía tokens CSS existentes; no hardcodear hex sueltos salvo excepciones (p. ej. % positivo/negativo).
- Do copy en español argentino, tono directo y utilitario.
- Don't introducir una segunda familia tipográfica o un accent púrpura/índigo/terracotta de “AI default”.
- Don't poner en el primer viewport pills decorativas o heroes con imagen.
- Don't mostrar un valor implícito cuando el ratio es dudoso (desvío mayor a 15% de la referencia).
- Don't usar cards con sombra multi-capa ni glassmorphism; el ring sutil alcanza.
- Don't saturar de badges: uno o dos por fila de datos, no clusters.
- Don't romper shadcn: extendé variantes CVA en los UI primitives en lugar de CSS one-off.
