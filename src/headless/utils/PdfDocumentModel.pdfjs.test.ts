import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { PdfDocumentModel } from './PdfDocumentModel'

const FIXTURE = new URL('../../../playground/scenes/assets/pricing-spec.pdf', import.meta.url)

describe('PdfDocumentModel on a real PDF read by pdf.js', () => {
  it('reads its pages, its outline and finds its words', async () => {
    const document = await getDocument({ data: new Uint8Array(readFileSync(FIXTURE)) }).promise
    const model = new PdfDocumentModel(document)
    expect(model.pageCount).toBe(4)
    expect((await model.pageSizes())[0]).toEqual({ width: 612, height: 792 })
    expect(await model.outline()).toEqual([
      { title: 'Annual billing', level: 1, page: 2 },
      { title: 'Checkout', level: 1, page: 3 },
    ])
    const found = await model.find('annual $1')
    expect(found.map((match) => match.page)).toEqual([2, 3])
    expect(found[0]?.boxes[0]?.y).toBeCloseTo(792 - 660 - 14, 0)
  })
})
