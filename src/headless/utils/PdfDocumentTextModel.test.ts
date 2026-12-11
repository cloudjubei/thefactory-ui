import { describe, expect, it } from 'vitest'
import { pdfFindOnPage } from './pdfDocument'
import { PdfDocumentTextModel } from './PdfDocumentTextModel'
import type { PdfDocumentText } from './pdfDocumentTypes'

const TEXT: PdfDocumentText = {
  pages: [
    {
      width: 612,
      height: 792,
      runs: [
        { str: 'Annual plans', x: 72, y: 60, width: 70, height: 12, endsLine: true },
        { str: 'renew yearly', x: 72, y: 74, width: 66, height: 12 },
      ],
    },
    { width: 792, height: 612, runs: [] },
    {
      width: 612,
      height: 792,
      runs: [{ str: 'Annual billing', x: 72, y: 100, width: 80, height: 12, endsLine: false }],
    },
  ],
  outline: [
    { title: 'Overview', level: 1, page: 1 },
    { title: 'Billing', level: 2, page: 3 },
    { title: 'Nowhere', level: 1, page: null },
  ],
}

describe('PdfDocumentTextModel', () => {
  const model = new PdfDocumentTextModel(TEXT)

  it('counts the pages and gives their sizes in points', async () => {
    expect(model.pageCount).toBe(3)
    expect(await model.pageSizes()).toEqual([
      { width: 612, height: 792 },
      { width: 792, height: 612 },
      { width: 612, height: 792 },
    ])
  })

  it('gives the outline as the backend read it', async () => {
    expect(await model.outline()).toEqual(TEXT.outline)
  })

  it('gives a page’s runs for the text layer, a line’s end kept only where it ends', async () => {
    expect(await model.textRuns(1)).toEqual([
      { str: 'Annual plans', x: 72, y: 60, width: 70, height: 12, endsLine: true },
      { str: 'renew yearly', x: 72, y: 74, width: 66, height: 12 },
    ])
    expect(await model.textRuns(3)).toEqual([
      { str: 'Annual billing', x: 72, y: 100, width: 80, height: 12 },
    ])
    expect(await model.textRuns(9)).toEqual([])
  })

  it('finds across every page in page order, as the pdf.js model does', async () => {
    const found = await model.find('annual')
    expect(found.map((match) => match.page)).toEqual([1, 3])
    expect(found[0]).toEqual(pdfFindOnPage(1, await model.textRuns(1), 'annual')[0])
    expect(await model.find('plans renew')).toHaveLength(1)
    expect(await model.find('  ')).toEqual([])
  })
})
