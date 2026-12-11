import { describe, expect, it } from 'vitest'
import {
  pdfFindOnPage,
  pdfFitWidthScale,
  pdfLinkOf,
  pdfNextRotation,
  pdfPageAtScroll,
  pdfPageWithin,
  pdfTextLayerRuns,
  pdfThumbScale,
  pdfZoomStep,
} from './pdfDocument'
import { PdfDocumentModel } from './PdfDocumentModel'
import type { PdfAnnotationSource, PdfDocumentSource, PdfTextRun } from './pdfDocumentTypes'

const run = (str: string, x: number, baseline: number, width: number, height = 10): PdfTextRun => ({
  str,
  transform: [height, 0, 0, height, x, baseline],
  width,
  height,
})

describe('the PDF viewer’s strip', () => {
  it('steps the zoom, fits the width, turns a quarter and keeps a page within the document', () => {
    expect(pdfZoomStep(1, 1)).toBe(1.1)
    expect(pdfZoomStep(1, -1)).toBe(0.9)
    expect(pdfZoomStep(1.3, -1)).toBe(1.25)
    expect(pdfZoomStep(4, 1)).toBe(4)
    expect(pdfZoomStep(0.5, -1)).toBe(0.5)
    expect(pdfFitWidthScale(612, 918)).toBe(1.5)
    expect(pdfFitWidthScale(0, 918)).toBe(1)
    expect([0, 90, 180, 270].map((turn) => pdfNextRotation(turn as 0))).toEqual([90, 180, 270, 0])
    expect([0, 3, 9, 2.6, Number.NaN].map((page) => pdfPageWithin(page, 4))).toEqual([
      1, 3, 4, 3, 1,
    ])
    expect(pdfPageWithin(2, 0)).toBe(1)
  })

  it('tells the page a reader is on from the middle of the view', () => {
    expect(pdfPageAtScroll([0, 800, 1600], 0, 600)).toBe(1)
    expect(pdfPageAtScroll([0, 800, 1600], 600, 600)).toBe(2)
    expect(pdfPageAtScroll([0, 800, 1600], 5000, 600)).toBe(3)
  })
})

describe('a PDF’s links', () => {
  it('lays a link’s box from the page’s top, and keeps only web and mail addresses', () => {
    const link = (more: Partial<PdfAnnotationSource>): PdfAnnotationSource => ({
      subtype: 'Link',
      rect: [10, 700, 110, 720],
      ...more,
    })
    expect(pdfLinkOf(link({ url: 'https://acme.dev/' }), 792)).toEqual({
      box: { x: 10, y: 72, width: 100, height: 20 },
      url: 'https://acme.dev/',
    })
    expect(pdfLinkOf(link({ unsafeUrl: 'mailto:sales@acme.dev' }), 792)?.url).toBe(
      'mailto:sales@acme.dev',
    )
    expect(pdfLinkOf(link({ url: 'javascript:alert(1)' }), 792)).toEqual({
      box: { x: 10, y: 72, width: 100, height: 20 },
    })
    expect(pdfLinkOf(link({ rect: [110, 720, 10, 700], dest: 'a' }), 792)).toEqual({
      box: { x: 10, y: 72, width: 100, height: 20 },
      dest: 'a',
    })
    expect(pdfLinkOf({ subtype: 'Widget', rect: [0, 0, 1, 1] }, 792)).toBeNull()
  })
})

describe('the text layer and Find', () => {
  const runs = pdfTextLayerRuns(
    [run('Annual $120', 72, 700, 110), run('', 0, 0, 0), run('twelve months', 72, 680, 130)],
    792,
  )

  it('lays runs out top-left in points, dropping empty ones', () => {
    expect(runs).toEqual([
      { str: 'Annual $120', x: 72, y: 82, width: 110, height: 10 },
      { str: 'twelve months', x: 72, y: 102, width: 130, height: 10 },
    ])
    expect(
      pdfTextLayerRuns(
        [{ str: 'a', transform: [0, 0, 0, 12, 1, 100], width: 5, height: 0 }],
        200,
      )[0]?.height,
    ).toBe(12)
  })

  it('finds words case-blind, across runs, with the boxes of the letters they cover', () => {
    const [dollars] = pdfFindOnPage(2, runs, '$120')
    expect(dollars?.page).toBe(2)
    expect(dollars?.boxes).toHaveLength(1)
    expect(dollars?.boxes[0]?.x).toBeCloseTo(138.43, 1)
    expect(dollars?.boxes[0]?.width).toBeCloseTo(43.57, 1)
    expect(dollars?.boxes[0]?.y).toBe(82)
    const across = pdfFindOnPage(2, runs, '$120 TWELVE')
    expect(across[0]?.boxes).toHaveLength(2)
    expect(pdfFindOnPage(2, runs, 'e')).toHaveLength(2)
    expect(pdfFindOnPage(2, runs, '  ')).toEqual([])
  })

  it('gives each letter its own share of the run: wide letters more room than narrow ones', () => {
    const heading = pdfTextLayerRuns([run('Annual billing', 72, 700, 140)], 792)
    const [annual] = pdfFindOnPage(1, heading, 'annual')
    expect(annual?.boxes[0]?.x).toBe(72)
    expect(annual?.boxes[0]?.width).toBeGreaterThan(70)
    const [billing] = pdfFindOnPage(1, heading, 'billing')
    const right = (billing?.boxes[0]?.x ?? 0) + (billing?.boxes[0]?.width ?? 0)
    expect(right).toBeCloseTo(212, 5)
    const odd = pdfTextLayerRuns([run('\u00e9t\u00e9', 0, 700, 30)], 792)
    expect(pdfFindOnPage(1, odd, '\u00e9')[0]?.boxes[0]?.width).toBeCloseTo(12, 5)
    const blank = pdfTextLayerRuns([run('ab', 0, 700, 0)], 792)
    expect(pdfFindOnPage(1, blank, 'a')[0]?.boxes[0]?.width).toBe(0)
  })

  it('marks the run a line ends on, from pdf.js’s own end-of-line items', () => {
    const eol = { ...run('', 0, 0, 0), hasEOL: true }
    expect(
      pdfTextLayerRuns([run('Plans', 72, 700, 30), eol, run('Team', 72, 700, 24)], 792).map(
        (one) => one.endsLine ?? false,
      ),
    ).toEqual([true, false])
    expect(
      pdfTextLayerRuns([{ ...run('Plans', 72, 700, 30), hasEOL: true }], 792)[0]?.endsLine,
    ).toBe(true)
  })

  it('finds words as pdf.js splits them: a lone space item, a word cut across runs, double spaces', () => {
    const layer = (...items: PdfTextRun[]) => pdfTextLayerRuns(items, 792)
    const generated = layer(
      run('Generated', 72, 700, 50),
      run(' ', 122, 700, 3),
      run('11/12/2026, 01:21:09', 125, 700, 100),
    )
    expect(pdfFindOnPage(1, generated, 'Generated 11/12')).toHaveLength(1)
    const split = layer(run('Pri', 72, 700, 15), run('cing', 87, 700, 20))
    expect(pdfFindOnPage(1, split, 'Pricing')[0]?.boxes).toEqual([
      { x: 72, y: 82, width: 15, height: 10 },
      { x: 87, y: 82, width: 20, height: 10 },
    ])
    expect(pdfFindOnPage(1, layer(run('Team  plan', 72, 700, 50)), 'team plan')).toHaveLength(1)
    const apart = layer(run('Team', 72, 700, 20), run('plan', 100, 700, 20))
    expect(pdfFindOnPage(1, apart, 'team plan')).toHaveLength(1)
    expect(pdfFindOnPage(1, apart, 'teamplan')).toEqual([])
    const ended = layer({ ...run('Team', 72, 700, 20), hasEOL: true }, run('plan', 92, 700, 20))
    expect(pdfFindOnPage(1, ended, 'team plan')).toHaveLength(1)
  })
})

describe('the PDF viewer’s thumbnails', () => {
  it('draw a page small, a wide one smaller so it stays within the sidebar', () => {
    expect(pdfThumbScale(612)).toBe(0.16)
    expect(pdfThumbScale(792) * 792).toBeCloseTo(98, 5)
    expect(pdfThumbScale(0)).toBe(0.16)
  })
})

describe('PdfDocumentModel', () => {
  const pages: {
    size: { width: number; height: number }
    runs: (PdfTextRun | { type: string })[]
    links?: PdfAnnotationSource[]
  }[] = [
    {
      size: { width: 612, height: 792 },
      runs: [run('Pricing spec', 72, 700, 120)],
      links: [
        { subtype: 'Link', rect: [72, 690, 192, 710], dest: [{ num: 9, gen: 0 }] },
        { subtype: 'Link', rect: [72, 600, 172, 612], url: 'https://acme.dev/pricing' },
        { subtype: 'Text', rect: [0, 0, 10, 10] },
      ],
    },
    {
      size: { width: 792, height: 612 },
      runs: [run('Annual $144', 72, 500, 110), { type: 'beginMarkedContent' }],
    },
  ]
  let reads = 0
  const source: PdfDocumentSource = {
    numPages: 2,
    getPage: async (n) => {
      reads += 1
      const page = pages[n - 1]!
      return {
        getViewport: () => page.size,
        getTextContent: async () => ({ items: page.runs }),
        getAnnotations: async () => page.links ?? [],
      }
    },
    getOutline: async () => [
      {
        title: 'Intro',
        dest: 'intro',
        items: [{ title: 'Plans', dest: [{ num: 9, gen: 0 }], items: [] }],
      },
      { title: 'Broken', dest: 'missing', items: [] },
      { title: 'By index', dest: [0], items: [] },
    ],
    getDestination: async (id) => (id === 'intro' ? [{ num: 3, gen: 0 }] : null),
    getPageIndex: async (ref) => (ref.num === 9 ? 1 : 0),
  }

  it('reads each page’s size once, the outline with its pages, and finds across pages', async () => {
    const model = new PdfDocumentModel(source)
    expect(model.pageCount).toBe(2)
    expect(await model.pageSizes()).toEqual([pages[0]!.size, pages[1]!.size])
    expect(await model.outline()).toEqual([
      { title: 'Intro', level: 1, page: 1 },
      { title: 'Plans', level: 2, page: 2 },
      { title: 'Broken', level: 1, page: null },
      { title: 'By index', level: 1, page: 1 },
    ])
    const found = await model.find('annual')
    expect(found.map((match) => [match.page, match.boxes[0]?.y])).toEqual([[2, 102]])
    const before = reads
    await model.textRuns(2)
    expect(reads).toBe(before)
    expect(await model.find(' ')).toEqual([])
  })

  it('reads a page’s links in page points from the top: to a page of its own, or out to an address', async () => {
    const model = new PdfDocumentModel(source)
    expect(await model.links(1)).toEqual([
      { box: { x: 72, y: 82, width: 120, height: 20 }, to: { kind: 'page', page: 2 } },
      {
        box: { x: 72, y: 180, width: 100, height: 12 },
        to: { kind: 'address', url: 'https://acme.dev/pricing' },
      },
    ])
    expect(await model.links(2)).toEqual([])
  })

  it('has an empty outline for a PDF with none, and no page for one it cannot resolve', async () => {
    expect(
      await new PdfDocumentModel({ ...source, getOutline: async () => null }).outline(),
    ).toEqual([])
    const failing = new PdfDocumentModel({
      ...source,
      getDestination: async () => {
        throw new Error('bad')
      },
    })
    expect((await failing.outline())[0]).toEqual({ title: 'Intro', level: 1, page: null })
  })
})
