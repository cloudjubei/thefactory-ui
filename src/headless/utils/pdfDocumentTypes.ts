/** A PDF reference to a page object, as a destination names it. */
export type PdfPageRef = { num: number; gen: number }

/** A run of a page's text, as pdf.js reads it: its words, its matrix (bottom-left origin) and size in points. */
export type PdfTextRun = {
  str: string
  transform: readonly number[]
  width: number
  height: number
  /** A line ends after it (pdf.js also gives an empty run with this set at a line's end). */
  hasEOL?: boolean
}

/** A page's annotation, as much of pdf.js's as the page model reads: its kind, box and link. */
export type PdfAnnotationSource = {
  subtype: string
  /** `[x1, y1, x2, y2]` in points, bottom-left origin. */
  rect: readonly number[]
  /** An absolute address pdf.js checked. */
  url?: string
  /** The address as the PDF wrote it. */
  unsafeUrl?: string
  /** A place in the PDF itself. */
  dest?: string | readonly unknown[] | null
}

/** One page of a PDF, as much of pdf.js's page as the page model reads. */
export interface PdfPageSource {
  getViewport(params: { scale: number }): { width: number; height: number }
  getTextContent(): Promise<{ items: readonly (PdfTextRun | { type: string })[] }>
  getAnnotations(): Promise<readonly PdfAnnotationSource[]>
}

/** A box on a page in points, top-left origin. */
export type PdfBox = { x: number; y: number; width: number; height: number }

/** A link annotation read off a page, before its place in the PDF is looked up. */
export type PdfLinkSpot = {
  box: PdfBox
  /** A web or mail address it opens. */
  url?: string
  /** A place in the PDF it goes to. */
  dest?: string | readonly unknown[]
}

/** A link on a page, laid over it: to another page of the PDF, or out to an address. */
export type PdfLink = {
  box: PdfBox
  to: { kind: 'page'; page: number } | { kind: 'address'; url: string }
}

/** An outline entry, as pdf.js gives it. */
export type PdfOutlineSource = {
  title: string
  dest: string | readonly unknown[] | null
  items: readonly PdfOutlineSource[]
}

/**
 * A loaded PDF, as much of pdf.js's document as the page model reads: a host loads it with
 * pdf.js (web) and hands it over, so the model stays free of pdf.js itself.
 */
export interface PdfDocumentSource {
  numPages: number
  getPage(pageNumber: number): Promise<PdfPageSource>
  getOutline(): Promise<readonly PdfOutlineSource[] | null>
  getDestination(id: string): Promise<readonly unknown[] | null>
  getPageIndex(ref: PdfPageRef): Promise<number>
}

/** A page's size in points, before any turn. */
export type PdfPageSize = { width: number; height: number }

/** A heading of the PDF's own outline (its bookmarks), with the page it goes to. */
export type PdfOutlineEntry = { title: string; level: number; page: number | null }

/** One match of Find, on its page, with the boxes it covers in page points (top-left origin). */
export type PdfFindMatch = {
  page: number
  /** Its place among the page's matches. */
  index: number
  boxes: { x: number; y: number; width: number; height: number }[]
}

/** A page's text laid out for the invisible text layer: each run's words and box in points. */
export type PdfTextLayerRun = {
  str: string
  x: number
  y: number
  width: number
  height: number
  /** A line of the page ends after it. */
  endsLine?: true
}

/** A run of a page's text as the backend reads it: its words and box in points from the page's top-left. */
export type PdfTextBox = {
  str: string
  x: number
  y: number
  width: number
  height: number
  /** A line of the page ends after it. */
  endsLine?: boolean
}

/** A page of a PDF as the backend reads it: its size in points as shown, and its text runs. */
export type PdfPageText = { width: number; height: number; runs: readonly PdfTextBox[] }

/**
 * A PDF's text as the backend reads it (`POST /chat-attachments/document-text`), for a viewer that
 * shows its pages as pictures: each page's runs, and its outline.
 */
export type PdfDocumentText = {
  pages: readonly PdfPageText[]
  outline: readonly PdfOutlineEntry[]
}
