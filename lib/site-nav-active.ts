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

export const CATEGORIAS_NAV_MATCH = ["/categorias", "/categoria"] as const
