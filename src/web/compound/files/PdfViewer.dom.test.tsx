import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PdfDocumentModel } from '../../../headless/utils/PdfDocumentModel'
import { PdfPagesProvider } from './PdfPagesContext'
import type { PdfPagesLoader } from './pdfPageViewerTypes'
import PdfViewer from './PdfViewer'

class StillResizeObserver {
  observe() {}
  disconnect() {}
}

beforeEach(() => vi.stubGlobal('ResizeObserver', StillResizeObserver))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const page = {
  getViewport: ({ scale }: { scale: number }) => ({ width: 612 * scale, height: 792 * scale }),
  getTextContent: async () => ({ items: [] }),
  getAnnotations: async () => [],
}
const load: PdfPagesLoader = async () => ({
  model: new PdfDocumentModel({
    numPages: 3,
    getPage: async () => page,
    getOutline: async () => null,
    getDestination: async () => null,
    getPageIndex: async () => 0,
  }),
  render: async () => {},
  destroy: () => {},
})

describe('PdfViewer', () => {
  it('shows a PDF in the page viewer where the app gives a loader', async () => {
    render(
      <PdfPagesProvider load={load}>
        <PdfViewer src="blob:spec" title="spec.pdf" />
      </PdfPagesProvider>,
    )
    await waitFor(() => expect(screen.getByText('of 3')).toBeTruthy())
    expect(screen.getByRole('textbox', { name: 'Find in document' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Download' })).toBeTruthy()
  })

  it('falls back to the browser’s own viewer without one', () => {
    const { container } = render(<PdfViewer src="blob:spec" title="spec.pdf" />)
    expect(container.querySelector('object')?.getAttribute('data')).toBe('blob:spec')
  })
})
