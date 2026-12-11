import { pdfFindOnPage } from './pdfDocument'
import type {
  PdfDocumentText,
  PdfFindMatch,
  PdfOutlineEntry,
  PdfPageSize,
  PdfTextLayerRun,
} from './pdfDocumentTypes'

/**
 * A PDF's words and outline as the backend read them, for a viewer that shows its pages as
 * pictures (the phone): the same Find as `PdfDocumentModel` (`pdfFindOnPage` on each page's runs)
 * and the PDF's own outline, with no pdf.js on the device.
 */
export class PdfDocumentTextModel {
  private readonly text: PdfDocumentText
  private readonly runs: PdfTextLayerRun[][]

  constructor(text: PdfDocumentText) {
    this.text = text
    this.runs = text.pages.map((page) =>
      page.runs.map(({ endsLine, ...run }) => (endsLine ? { ...run, endsLine: true } : run)),
    )
  }

  get pageCount(): number {
    return this.text.pages.length
  }

  /** Every page's size in points as shown, in order. */
  async pageSizes(): Promise<PdfPageSize[]> {
    return this.text.pages.map(({ width, height }) => ({ width, height }))
  }

  /** The PDF's own outline, flattened with each entry's level and page; empty when it has none. */
  async outline(): Promise<PdfOutlineEntry[]> {
    return [...this.text.outline]
  }

  /** A page's text runs in points; none for a page it does not have. */
  async textRuns(page: number): Promise<PdfTextLayerRun[]> {
    return this.runs[page - 1] ?? []
  }

  /** Every match of the words on every page, in page order. */
  async find(query: string): Promise<PdfFindMatch[]> {
    if (!query.trim()) return []
    return this.runs.flatMap((runs, index) => pdfFindOnPage(index + 1, runs, query))
  }
}
