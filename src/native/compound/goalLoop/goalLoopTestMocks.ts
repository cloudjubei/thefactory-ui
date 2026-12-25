/** The drawing parts of react-native-svg as plain SVG, for the Loop tab's tests. */
export const svgMock = {
  default: 'svg',
  Circle: 'circle',
  G: 'g',
  Line: 'line',
  Path: 'path',
  Polygon: 'polygon',
  Polyline: 'polyline',
  Rect: 'rect',
  Text: 'text',
}

/** A colour as the page's own styles give it back, to compare a part's with a token's. */
export function colourOnPage(colour: string): string {
  const probe = document.createElement('i')
  probe.style.color = colour
  return probe.style.color
}
