import { describe, expect, it, vi } from 'vitest'

const loaded = vi.hoisted(() => ({
  document: { getPage: vi.fn(), loadingTask: { destroy: vi.fn(async () => {}) } },
  model: { pageCount: 2 },
}))
const renderPdfjsPage = vi.hoisted(() => vi.fn(async () => {}))
vi.mock('../../utils/pdfjsDocument', () => ({
  loadPdfjsDocument: vi.fn(async () => loaded),
  renderPdfjsPage,
}))

import { loadPdfjsDocument } from '../../utils/pdfjsDocument'
import { pdfjsPagesLoader } from './pdfjsPagesLoader'

describe('pdfjsPagesLoader', () => {
  it('loads with pdf.js on its worker and draws pages at the screen’s density', async () => {
    vi.stubGlobal('window', { devicePixelRatio: 2 })
    const pages = await pdfjsPagesLoader('/worker.mjs')('https://h/a.pdf')
    expect(loadPdfjsDocument).toHaveBeenCalledWith('https://h/a.pdf', '/worker.mjs')
    expect(pages.model).toBe(loaded.model)
    const canvas = {} as HTMLCanvasElement
    await pages.render(1, canvas, 1.5, 90)
    expect(renderPdfjsPage).toHaveBeenCalledWith(loaded.document, 1, canvas, 1.5, 90, 2)
    vi.unstubAllGlobals()
  })

  it('lets the PDF go from pdf.js’s worker once it is put away', async () => {
    const pages = await pdfjsPagesLoader('/worker.mjs')('https://h/a.pdf')
    expect(loaded.document.loadingTask.destroy).not.toHaveBeenCalled()
    pages.destroy()
    expect(loaded.document.loadingTask.destroy).toHaveBeenCalledTimes(1)
  })
})
