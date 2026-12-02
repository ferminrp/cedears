/**
 * Column widths shared by the home SSR table (.ch-table) and the interactive
 * list (.ch-list) on md+. With auto table layout every column used to size to
 * its widest cell, so filtering, searching or swapping the static table for the
 * interactive one moved the columns sideways. Fixed widths (≥ the widest value
 * each column shows) keep them put; "Empresa" takes the remaining space.
 * Phones (< md) render rows as a grid and ignore these.
 */
export const CEDEAR_TABLE_COL = {
  ticker: "w-28",
  market: "w-36",
  price: "w-32",
  pct: "w-24",
  ratio: "w-20",
  original: "w-32",
} as const
