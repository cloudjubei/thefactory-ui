import type { PageRotation } from '../../../headless/utils/attachmentPointingTypes'
import type { PdfDocumentModel } from '../../../headless/utils/PdfDocumentModel'

/** A PDF ready to draw: its model, a way to draw one page on a canvas, and a way to let it go. */
export type PdfPagesDocument = {
  model: PdfDocumentModel
  render: (
    page: number,
    canvas: HTMLCanvasElement,
    scale: number,
    rotation: PageRotation,
  ) => Promise<void>
  /** Lets the PDF go (pdf.js keeps every loaded one in its worker until then); once, when done. */
  destroy: () => void
}

/** Loads a PDF from its address for the page viewer (pdf.js on the web: `pdfjsPagesLoader`). */
export type PdfPagesLoader = (url: string) => Promise<PdfPagesDocument>

/** Where the page viewer starts, for showcase scenes: a find, a zoom, a page, the outline, a turn. */
export type PdfPageViewerStart = {
  find?: string
  scale?: number
  page?: number
  outline?: boolean
  rotation?: PageRotation
}
