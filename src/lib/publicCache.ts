type HeaderResponse = { setHeader(name: string, value: string): unknown };

export function setPrivateNoStore(res: HeaderResponse): void {
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
}

export function setPublicContentCache(res: HeaderResponse): void {
  // Short CDN-only freshness window for informational pages (no checkout/session).
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=30, must-revalidate");
}
