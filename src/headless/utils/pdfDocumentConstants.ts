import type { PageRotation } from './attachmentPointingTypes'

/** The zoom steps − and + move through, as a share of the page's own size. */
export const PDF_ZOOM_STEPS: readonly number[] = [0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 2, 3, 4]

/** The turns Rotate steps through, a quarter at a time. */
export const PDF_ROTATIONS: readonly PageRotation[] = [0, 90, 180, 270]

/**
 * Find reads two runs on one line as one word unless the space between them is wider than this
 * share of the run's height: pdf.js cuts words across runs and gives spaces as runs of their own.
 */
export const PDF_FIND_WORD_GAP_SHARE = 0.2

/** Find reads the next run as on another line once it sits this share of the run's height off it. */
export const PDF_FIND_LINE_SHIFT_SHARE = 0.5

/**
 * How wide each printable ASCII letter is, from a space (32) to a tilde (126), in thousandths of
 * the font size: Helvetica's widths. Find shares a run's width among its letters by these, so a
 * match covers the letters it found in a proportional font.
 */
export const PDF_FIND_LETTER_WIDTHS: readonly number[] = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556,
  556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667,
  611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667,
  667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500,
  222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
]

/** The first letter code {@link PDF_FIND_LETTER_WIDTHS} gives a width for. */
export const PDF_FIND_LETTER_WIDTHS_FROM = 32

/** How wide Find takes any other letter to be, in thousandths of the font size. */
export const PDF_FIND_LETTER_WIDTH_OTHER = 556

/** How small the Pages sidebar draws a page, as a share of its own size. */
export const PDF_THUMB_SCALE = 0.16

/** The widest a page's thumbnail may be, in pixels, to stay within the Pages sidebar. */
export const PDF_THUMB_WIDTH_PX = 98

/** The addresses a PDF's link may open outside: the web and mail, never scripts or files. */
export const PDF_LINK_SCHEMES: readonly string[] = ['http:', 'https:', 'mailto:']

/** The PDF viewer's own strip under the header: what the browser's viewer gave, kept. */
export const PDF_VIEWER_TEXT = {
  find: 'Find in document',
  findCount: (at: number, of: number) => (of === 0 ? 'No matches' : `${at} of ${of}`),
  previousMatch: 'Previous match',
  nextMatch: 'Next match',
  closeFind: 'Close find',
  zoomOut: 'Zoom out',
  zoomIn: 'Zoom in',
  fitWidth: 'Fit width',
  zoomPercent: (scale: number) => `${Math.round(scale * 100)}%`,
  page: 'Page',
  ofPages: (count: number) => `of ${count}`,
  rotate: 'Rotate',
  print: 'Print',
  download: 'Download',
  pages: 'Pages',
  outline: 'Outline',
  pageLabel: (page: number) => `Page ${page}`,
  goToPage: (page: number) => `Go to page ${page}`,
  tools: 'PDF tools',
  noteCount: (count: number) => (count === 1 ? '1 note' : `${count} notes`),
} as const
