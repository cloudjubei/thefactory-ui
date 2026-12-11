import { pdfFindOnPage, pdfLinkOf, pdfTextLayerRuns } from './pdfDocument'
import type {
  PdfDocumentSource,
  PdfFindMatch,
  PdfLink,
  PdfOutlineEntry,
  PdfOutlineSource,
  PdfPageRef,
  PdfPageSize,
  PdfTextLayerRun,
  PdfTextRun,
} from './pdfDocumentTypes'

const isTextRun = (item: unknown): item is PdfTextRun =>
  !!item &&
  typeof (item as PdfTextRun).str === 'string' &&
  Array.isArray((item as PdfTextRun).transform)

const isPageRef = (value: unknown): value is PdfPageRef =>
  !!value &&
  typeof value === 'object' &&
  typeof (value as PdfPageRef).num === 'number' &&
  typeof (value as PdfPageRef).gen === 'number'

/**
 * A loaded PDF as the page viewer reads it: its pages' sizes in points, its own outline with the
 * page each entry goes to, each page's text laid out for the invisible text layer (select, copy,
 * find), and Find across every page. Each page is read once. The host loads the document with
 * pdf.js and hands it over.
 */
export class PdfDocumentModel {
  private readonly source: PdfDocumentSource
  private sizes: Promise<PdfPageSize[]> | null = null
  private readonly texts = new Map<number, Promise<PdfTextLayerRun[]>>()

  constructor(source: PdfDocumentSource) {
    this.source = source
  }

  get pageCount(): number {
    return this.source.numPages
  }

  /** Every page's size in points, in order. */
  pageSizes(): Promise<PdfPageSize[]> {
    this.sizes ??= Promise.all(
      Array.from({ length: this.pageCount }, async (_, index) => {
        const page = await this.source.getPage(index + 1)
        const { width, height } = page.getViewport({ scale: 1 })
        return { width, height }
      }),
    )
    return this.sizes
  }

  /** The PDF's own outline, flattened with each entry's level and page; empty when it has none. */
  async outline(): Promise<PdfOutlineEntry[]> {
    const entries = (await this.source.getOutline()) ?? []
    const flat: PdfOutlineEntry[] = []
    const walk = async (items: readonly PdfOutlineSource[], level: number): Promise<void> => {
      for (const item of items) {
        flat.push({ title: item.title, level, page: await this.pageOf(item.dest) })
        await walk(item.items ?? [], level + 1)
      }
    }
    await walk(entries, 1)
    return flat
  }

  /** A page's text runs laid out in points for the text layer. */
  textRuns(page: number): Promise<PdfTextLayerRun[]> {
    let runs = this.texts.get(page)
    if (!runs) {
      runs = (async () => {
        const [proxy, sizes] = await Promise.all([this.source.getPage(page), this.pageSizes()])
        const content = await proxy.getTextContent()
        return pdfTextLayerRuns(content.items.filter(isTextRun), sizes[page - 1]?.height ?? 0)
      })()
      this.texts.set(page, runs)
    }
    return runs
  }

  /** A page's links in points from its top: to another of its pages, or out to a web or mail address. */
  async links(page: number): Promise<PdfLink[]> {
    const [proxy, sizes] = await Promise.all([this.source.getPage(page), this.pageSizes()])
    const height = sizes[page - 1]?.height ?? 0
    const spots = (await proxy.getAnnotations()).flatMap((annotation) => {
      const spot = pdfLinkOf(annotation, height)
      return spot ? [spot] : []
    })
    const links = await Promise.all(
      spots.map(async ({ box, url, dest }): Promise<PdfLink | null> => {
        if (url) return { box, to: { kind: 'address', url } }
        const to = dest ? await this.pageOf(dest) : null
        return to ? { box, to: { kind: 'page', page: to } } : null
      }),
    )
    return links.filter((link): link is PdfLink => link !== null)
  }

  /** Every match of the words on every page, in page order. */
  async find(query: string): Promise<PdfFindMatch[]> {
    if (!query.trim()) return []
    const pages = Array.from({ length: this.pageCount }, (_, index) => index + 1)
    const found = await Promise.all(
      pages.map(async (page) => pdfFindOnPage(page, await this.textRuns(page), query)),
    )
    return found.flat()
  }

  private async pageOf(dest: PdfOutlineSource['dest']): Promise<number | null> {
    try {
      const explicit = typeof dest === 'string' ? await this.source.getDestination(dest) : dest
      const target = explicit?.[0]
      if (typeof target === 'number') return target + 1
      if (isPageRef(target)) return (await this.source.getPageIndex(target)) + 1
      return null
    } catch {
      return null
    }
  }
}
