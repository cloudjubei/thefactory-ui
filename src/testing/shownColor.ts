/** A `#rrggbb` colour as the page reports it once it is shown. */
export function shownColor(hex: string): string {
  const channels = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16))
  return `rgb(${channels.join(', ')})`
}
