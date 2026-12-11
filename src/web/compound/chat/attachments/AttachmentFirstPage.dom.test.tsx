import { cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PdfPagesProvider } from '../../files/PdfPagesContext'
import type { PdfPagesDocument, PdfPagesLoader } from '../../files/pdfPageViewerTypes'
import AttachmentFirstPage from './AttachmentFirstPage'

afterEach(cleanup)

function pdf(destroy: () => void): PdfPagesDocument {
  return {
    model: { pageSizes: async () => [{ width: 612, height: 792 }] } as never,
    render: vi.fn(async () => {}),
    destroy,
  }
}

const first = (load: PdfPagesLoader, url = 'blob:pdf') =>
  render(
    <PdfPagesProvider load={load}>
      <AttachmentFirstPage
        url={url}
        widthPx={120}
        fallback={<i>icon</i>}
        className=""
        data={{ 'data-tile-face': 'page' }}
      />
    </PdfPagesProvider>,
  )

describe('AttachmentFirstPage', () => {
  it('draws the first page, and lets the PDF go once it is put away', async () => {
    const destroy = vi.fn()
    const document = pdf(destroy)
    const view = first(async () => document)
    await waitFor(() => expect(document.render).toHaveBeenCalled())
    expect(destroy).not.toHaveBeenCalled()
    view.unmount()
    expect(destroy).toHaveBeenCalledTimes(1)
  })

  it('lets a PDF go that finished reading after it was put away', async () => {
    const destroy = vi.fn()
    let finish: () => void = () => {}
    const view = first(
      () =>
        new Promise((resolve) => {
          finish = () => resolve(pdf(destroy))
        }),
    )
    view.unmount()
    finish()
    await waitFor(() => expect(destroy).toHaveBeenCalledTimes(1))
  })

  it('shows its fallback where the PDF cannot be read', async () => {
    const view = first(async () => Promise.reject(new Error('no')))
    await waitFor(() => expect(view.getByText('icon')).toBeTruthy())
  })
})
