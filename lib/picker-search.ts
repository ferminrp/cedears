import { rankBySearch } from "@/lib/cedear-search"

export type SearchableAsset = {
  ticker: string
  name: string
  tickerOriginal?: string
  tags?: readonly string[]
}

/**
 * Best matches first, so Enter picks the most likely ticker. Selected tickers
 * are omitted.
 */
export function rankPickerResults<T extends SearchableAsset>(
  assets: readonly T[],
  query: string,
  selected: ReadonlySet<string>,
  limit = 8,
): T[] {
  if (query.trim() === "") return []

  return rankBySearch(
    assets.filter((asset) => !selected.has(asset.ticker)),
    query,
    (asset) => asset,
  ).slice(0, limit)
}
