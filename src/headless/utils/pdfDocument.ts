import type { PageRotation } from './attachmentPointingTypes'
import {
  PDF_FIND_LETTER_WIDTHS,
  PDF_FIND_LETTER_WIDTHS_FROM,
  PDF_FIND_LETTER_WIDTH_OTHER,
  PDF_FIND_LINE_SHIFT_SHARE,
  PDF_FIND_WORD_GAP_SHARE,
  PDF_LINK_SCHEMES,
  PDF_ROTATIONS,
  PDF_THUMB_SCALE,
  PDF_THUMB_WIDTH_PX,
  PDF_ZOOM_STEPS,
} from './pdfDocumentConstants'
import type {
  PdfAnnotationSource,
  PdfFindMatch,
  PdfLinkSpot,
  PdfTextLayerRun,
  PdfTextRun,
} from './pdfDocumentTypes'

/**
 * The scale a page's thumbnail is drawn at, from the page's width in points as it is turned: the
 * thumbnails' own scale, or smaller where a wide page would spill past the sidebar. Pure.
 */
export function pdfThumbScale(width: number): number {
  return width > 0 ? Math.min(PDF_THUMB_SCALE, PDF_THUMB_WIDTH_PX / width) : PDF_THUMB_SCALE
}

/** The next zoom step up (`+`) or down (`−`) from a scale, staying within the steps. Pure. */
export function pdfZoomStep(scale: number, direction: 1 | -1): number {
  if (direction > 0)
    return PDF_ZOOM_STEPS.find((step) => step > scale + 1e-6) ?? PDF_ZOOM_STEPS.at(-1)!
  return [...PDF_ZOOM_STEPS].reverse().find((step) => step < scale - 1e-6) ?? PDF_ZOOM_STEPS[0]!
}

/** The scale at which a page of this width in points fills the width given in CSS pixels. Pure. */
export function pdfFitWidthScale(pageWidth: number, room: number): number {
  return pageWidth > 0 && room > 0 ? room / pageWidth : 1
}

/** The next quarter turn clockwise. Pure. */
export function pdfNextRotation(rotation: PageRotation): PageRotation {
  return PDF_ROTATIONS[(PDF_ROTATIONS.indexOf(rotation) + 1) % PDF_ROTATIONS.length]!
}

/** A page number typed in the page box, kept within the document. Pure. */
export function pdfPageWithin(page: number, count: number): number {
  if (!Number.isFinite(page) || count < 1) return 1
  return Math.min(Math.max(Math.round(page), 1), count)
}

/**
 * The page a reader is on in a column of pages: the last whose top is at or above the middle of
 * the view. `tops` are each page's top in the column, in order. Pure.
 */
export function pdfPageAtScroll(
  tops: readonly number[],
  scrollTop: number,
  viewHeight: number,
): number {
  const middle = scrollTop + viewHeight / 2
  let page = 1
  tops.forEach((top, index) => {
    if (top <= middle) page = index + 1
  })
  return page
}

/**
 * A page's text runs as the text layer lays them: top-left boxes in points, each marked where a
 * line ends (by the run itself or by the empty run pdf.js gives after it). Pure.
 */
export function pdfTextLayerRuns(
  runs: readonly PdfTextRun[],
  pageHeight: number,
): PdfTextLayerRun[] {
  const laid: PdfTextLayerRun[] = []
  for (const run of runs) {
    if (run.str.length === 0) {
      const last = laid.at(-1)
      if (run.hasEOL && last) last.endsLine = true
      continue
    }
    const height = run.height || Math.abs(run.transform[3] ?? 0)
    laid.push({
      str: run.str,
      x: run.transform[4] ?? 0,
      y: pageHeight - (run.transform[5] ?? 0) - height,
      width: run.width,
      height,
      ...(run.hasEOL ? { endsLine: true as const } : {}),
    })
  }
  return laid
}

function spaceBetween(before: PdfTextLayerRun, after: PdfTextLayerRun): boolean {
  if (before.endsLine) return true
  const size = Math.max(before.height, 1)
  if (Math.abs(after.y - before.y) > size * PDF_FIND_LINE_SHIFT_SHARE) return true
  const gap = after.x - (before.x + before.width)
  return gap < -size * PDF_FIND_LINE_SHIFT_SHARE || gap > size * PDF_FIND_WORD_GAP_SHARE
}

function letterWidth(letter: string): number {
  const at = letter.charCodeAt(0) - PDF_FIND_LETTER_WIDTHS_FROM
  return PDF_FIND_LETTER_WIDTHS[at] ?? PDF_FIND_LETTER_WIDTH_OTHER
}

type PageText = { text: string; owners: { run: number; at: number }[] }

function pageTextOf(runs: readonly PdfTextLayerRun[]): PageText {
  let text = ''
  const owners: PageText['owners'] = []
  const put = (letter: string, run: number, at: number) => {
    const space = /\s/.test(letter)
    if (space && (text === '' || text.endsWith(' '))) return
    text += space ? ' ' : letter.toLowerCase()
    owners.push({ run, at })
  }
  runs.forEach((run, index) => {
    const before = runs[index - 1]
    if (before && spaceBetween(before, run)) put(' ', -1, 0)
    for (let at = 0; at < run.str.length; at += 1) put(run.str[at]!, index, at)
  })
  return { text, owners }
}

/**
 * Every match of `query` on a page, case and spacing ignored, with the boxes of the runs' letters
 * it covers (a run's letters share its width by Helvetica's letter widths). Runs join as pdf.js lays them: with a space
 * where a line ends or the runs stand apart, without one where a word is cut across runs; any
 * run of spaces reads as one. Pure.
 */
export function pdfFindOnPage(
  page: number,
  runs: readonly PdfTextLayerRun[],
  query: string,
): PdfFindMatch[] {
  const wanted = query.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!wanted) return []
  const { text, owners } = pageTextOf(runs)
  const matches: PdfFindMatch[] = []
  let from = text.indexOf(wanted)
  while (from >= 0) {
    const spans = new Map<number, { first: number; last: number }>()
    for (let at = from; at < from + wanted.length; at += 1) {
      const owner = owners[at]!
      if (owner.run < 0) continue
      const span = spans.get(owner.run)
      spans.set(owner.run, span ? { ...span, last: owner.at } : { first: owner.at, last: owner.at })
    }
    const boxes = [...spans.entries()].map(([index, span]) => {
      const run = runs[index]!
      const widths = run.str.split('').map(letterWidth)
      const total = widths.reduce((sum, width) => sum + width, 0)
      const share = (from: number, to: number) =>
        (widths.slice(from, to).reduce((sum, width) => sum + width, 0) / total) * run.width
      return {
        x: run.x + share(0, span.first),
        y: run.y,
        width: share(span.first, span.last + 1),
        height: run.height,
      }
    })
    matches.push({ page, index: matches.length, boxes })
    from = text.indexOf(wanted, from + wanted.length)
  }
  return matches
}

function openableAddress(address: string | undefined): string | undefined {
  if (!address) return undefined
  try {
    return PDF_LINK_SCHEMES.includes(new URL(address).protocol) ? address : undefined
  } catch {
    return undefined
  }
}

/**
 * A link annotation as the page viewer lays it over a page: its box in points from the page's top
 * (`pageHeight` tall), the web or mail address it opens or the place in the PDF it goes to. Null
 * for any other annotation. Pure.
 */
export function pdfLinkOf(annotation: PdfAnnotationSource, pageHeight: number): PdfLinkSpot | null {
  if (annotation.subtype !== 'Link') return null
  const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = annotation.rect
  const box = {
    x: Math.min(x1, x2),
    y: pageHeight - Math.max(y1, y2),
    width: Math.abs(x2 - x1),
    height: Math.abs(y2 - y1),
  }
  const url = openableAddress(annotation.url ?? annotation.unsafeUrl)
  if (url) return { box, url }
  return annotation.dest ? { box, dest: annotation.dest } : { box }
}
