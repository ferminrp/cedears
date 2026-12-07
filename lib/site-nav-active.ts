/** Whether a nav href (or optional match prefixes) should show as the current page. */
export function isNavLinkActive(
  currentPath: string,
  href: string,
  match?: readonly string[],
): boolean {
  const prefixes = match ?? [href]
  return prefixes.some((prefix) =>
    prefix === "/"
      ? currentPath === "/"
      : currentPath === prefix || currentPath.startsWith(`${prefix}/`),
  )
}

export function matchesAnyNavHref(
  currentPath: string,
  hrefs: readonly string[],
): boolean {
  return hrefs.some((href) => isNavLinkActive(currentPath, href))
}

/** Prefixes that light the Categorías desktop/Más link. */
export const CATEGORIAS_NAV_MATCH = ["/categorias", "/categoria"] as const
