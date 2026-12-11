import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { PageRotation } from '../../headless/utils/attachmentPointingTypes'
import { PdfDocumentModel } from '../../headless/utils/PdfDocumentModel'

/** A PDF loaded with pdf.js: the document the page viewer draws, and the model it reads. */
export type PdfjsDocument = { document: PDFDocumentProxy; model: PdfDocumentModel }

/**
 * Loads a PDF with pdf.js for the page viewer. pdf.js is imported only when a PDF opens, and runs
 * its worker from `workerSrc`, the address the host's bundler gives pdf.js's worker file.
 */
export async function loadPdfjsDocument(url: string, workerSrc: string): Promise<PdfjsDocument> {
  const pdfjs = await import('pdfjs-dist')
  if (pdfjs.GlobalWorkerOptions.workerSrc !== workerSrc)
    pdfjs.GlobalWorkerOptions.workerSrc = workerSrc
  const document = await pdfjs.getDocument({ url }).promise
  return { document, model: new PdfDocumentModel(document) }
}

/**
 * Draws one page of a PDF on a canvas at a scale and a quarter turn: the canvas holds the screen's
 * own pixels (`density`, the device pixel ratio) and is laid out at the page's CSS size.
 */
export async function renderPdfjsPage(
  document: Pick<PDFDocumentProxy, 'getPage'>,
  page: number,
  canvas: HTMLCanvasElement,
  scale: number,
  rotation: PageRotation,
  density: number,
): Promise<void> {
  const proxy = await document.getPage(page)
  const viewport = proxy.getViewport({ scale: scale * density, rotation })
  canvas.width = Math.round(viewport.width)
  canvas.height = Math.round(viewport.height)
  canvas.style.width = `${viewport.width / density}px`
  canvas.style.height = `${viewport.height / density}px`
  await proxy.render({ canvas, viewport }).promise
}
