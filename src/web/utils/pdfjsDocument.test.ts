import { describe, expect, it, vi } from 'vitest'

const getDocument = vi.fn()
const GlobalWorkerOptions = { workerSrc: '' }
vi.mock('pdfjs-dist', () => ({ getDocument, GlobalWorkerOptions }))

import { loadPdfjsDocument, renderPdfjsPage } from './pdfjsDocument'

describe('loadPdfjsDocument', () => {
  it('loads the PDF with pdf.js on its worker and hands back the document and its model', async () => {
    const document = {
      numPages: 3,
      getPage: vi.fn(),
      getOutline: vi.fn(),
      getDestination: vi.fn(),
      getPageIndex: vi.fn(),
    }
    getDocument.mockReturnValue({ promise: Promise.resolve(document) })
    const loaded = await loadPdfjsDocument('https://h/media?page', '/pdf.worker.mjs')
    expect(GlobalWorkerOptions.workerSrc).toBe('/pdf.worker.mjs')
    expect(getDocument).toHaveBeenCalledWith({ url: 'https://h/media?page' })
    expect(loaded.document).toBe(document)
    expect(loaded.model.pageCount).toBe(3)
  })
})

describe('renderPdfjsPage', () => {
  it('draws a page on a canvas at a scale and turn, sharp on a dense screen', async () => {
    const render = vi.fn(() => ({ promise: Promise.resolve() }))
    const getViewport = vi.fn(({ scale }: { scale: number }) => ({
      width: 100 * scale,
      height: 200 * scale,
    }))
    const page = { getViewport, render }
    const document = { getPage: vi.fn(async () => page) }
    const canvas = { width: 0, height: 0, style: { width: '', height: '' } }
    await renderPdfjsPage(document as never, 2, canvas as unknown as HTMLCanvasElement, 1.5, 90, 2)
    expect(document.getPage).toHaveBeenCalledWith(2)
    expect(getViewport).toHaveBeenCalledWith({ scale: 3, rotation: 90 })
    expect(canvas.width).toBe(300)
    expect(canvas.height).toBe(600)
    expect(canvas.style.width).toBe('150px')
    expect(canvas.style.height).toBe('300px')
    expect(render).toHaveBeenCalledWith({ canvas, viewport: { width: 300, height: 600 } })
  })
})
