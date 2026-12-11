import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PdfDocumentModel } from '../../../headless/utils/PdfDocumentModel'
import { PDF_THUMB_WIDTH_PX } from '../../../headless/utils/pdfDocumentConstants'
import type { PdfAnnotationSource } from '../../../headless/utils/pdfDocumentTypes'
import PdfPageViewer from './PdfPageViewer'
import type { PdfPagesLoader } from './pdfPageViewerTypes'

const observers: ((width: number, height: number) => void)[] = []
class MeasuringResizeObserver {
  private readonly report: ResizeObserverCallback
  constructor(report: ResizeObserverCallback) {
    this.report = report
  }
  observe() {
    observers.push((width, height) =>
      this.report([{ contentRect: { width, height } } as ResizeObserverEntry], this as never),
    )
  }
  disconnect() {}
}

const LINKS: PdfAnnotationSource[] = [
  { subtype: 'Link', rect: [72, 690, 192, 710], dest: [2] },
  { subtype: 'Link', rect: [72, 600, 172, 612], url: 'https://acme.dev/pricing' },
]

type Draw = (page: number, canvas: HTMLCanvasElement, scale: number, rotation: number) => void

function loader(draw: Draw = () => {}, destroy: () => void = () => {}): PdfPagesLoader {
  const page = (number: number) => ({
    getViewport: ({ scale }: { scale: number }) => ({ width: 600 * scale, height: 800 * scale }),
    getTextContent: async () => ({ items: [] }),
    getAnnotations: async () => (number === 1 ? LINKS : []),
  })
  return async () => ({
    model: new PdfDocumentModel({
      numPages: 4,
      getPage: async (number) => page(number),
      getOutline: async () => null,
      getDestination: async () => null,
      getPageIndex: async () => 0,
    }),
    render: async (page, canvas, scale, rotation) => draw(page, canvas, scale, rotation),
    destroy,
  })
}

beforeEach(() => {
  observers.length = 0
  vi.stubGlobal('ResizeObserver', MeasuringResizeObserver)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const scroller = () => document.querySelector<HTMLDivElement>('[data-pages-body]')!

describe('PdfPageViewer', () => {
  it('lets the PDF it read go once it shows another or is closed', async () => {
    const destroy = vi.fn()
    const load = loader(undefined, destroy)
    const view = render(<PdfPageViewer url="blob:one" title="spec.pdf" load={load} />)
    await waitFor(() => expect(screen.getByText('of 4')).toBeTruthy())
    view.rerender(<PdfPageViewer url="blob:two" title="spec.pdf" load={load} />)
    expect(destroy).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.getByText('of 4')).toBeTruthy())
    view.unmount()
    expect(destroy).toHaveBeenCalledTimes(2)
  })

  it('lets a PDF go that finished reading after it was closed', async () => {
    const destroy = vi.fn()
    let finish: () => void = () => {}
    const slow: PdfPagesLoader = (url) =>
      new Promise((resolve) => {
        finish = () => void loader(undefined, destroy)(url).then(resolve)
      })
    const view = render(<PdfPageViewer url="blob:one" title="spec.pdf" load={slow} />)
    view.unmount()
    finish()
    await waitFor(() => expect(destroy).toHaveBeenCalledTimes(1))
  })

  it('opens at the host’s page and stays there once its width is measured', async () => {
    const onPage = vi.fn()
    render(
      <PdfPageViewer url="blob:spec" title="spec.pdf" load={loader()} page={2} onPage={onPage} />,
    )
    await waitFor(() => expect(screen.getByText('of 4')).toBeTruthy())
    Object.defineProperty(scroller(), 'clientHeight', { value: 600 })
    fireEvent.scroll(scroller())
    act(() => observers.forEach((measure) => measure(348, 600)))
    fireEvent.scroll(scroller())
    const top = 16 + 800 * 0.5 + 16
    expect(scroller().scrollTop).toBe(top - 16)
    expect(onPage).not.toHaveBeenCalledWith(1, 4)
    expect(screen.getByRole('button', { name: 'Page 2' }).getAttribute('aria-current')).toBe('page')
  })

  it('keeps the page it went to while small pages put another in the middle of the view', async () => {
    const onPage = vi.fn()
    render(
      <PdfPageViewer url="blob:spec" title="spec.pdf" load={loader()} page={2} onPage={onPage} />,
    )
    await waitFor(() => expect(screen.getByText('of 4')).toBeTruthy())
    Object.defineProperty(scroller(), 'clientHeight', { value: 900 })
    act(() => observers.forEach((measure) => measure(348, 900)))
    fireEvent.scroll(scroller())
    expect(onPage).not.toHaveBeenCalledWith(3, 4)
    expect(screen.getByRole('button', { name: 'Page 2' }).getAttribute('aria-current')).toBe('page')
    scroller().scrollTop = 500
    fireEvent.scroll(scroller())
    expect(onPage).toHaveBeenCalledWith(3, 4)
  })

  it('lays a page’s links over it: one goes to its page, one opens outside', async () => {
    render(<PdfPageViewer url="blob:spec" title="spec.pdf" load={loader()} />)
    const out = await screen.findByRole('link', { name: 'https://acme.dev/pricing' })
    expect(out.getAttribute('target')).toBe('_blank')
    expect(out.getAttribute('rel')).toBe('noreferrer noopener')
    fireEvent.click(screen.getByRole('button', { name: 'Go to page 3' }))
    expect(screen.getByRole('button', { name: 'Page 3' }).getAttribute('aria-current')).toBe('page')
  })

  it('downloads and prints the file itself, never leaving the app for it', async () => {
    const blob = new Blob(['%PDF'], { type: 'application/pdf' })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(blob)),
    )
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:file'), revokeObjectURL: vi.fn() }),
    )
    const clicks: HTMLAnchorElement[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicks.push(this)
    })
    render(<PdfPageViewer url="https://backend/media?sig=1" title="spec.pdf" load={loader()} />)
    await waitFor(() => expect(screen.getByText('of 4')).toBeTruthy())
    expect(screen.queryByRole('link', { name: 'Download' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Download' }))
    await waitFor(() => expect(clicks.length).toBe(1))
    expect(clicks[0]!.getAttribute('href')).toBe('blob:file')
    expect(clicks[0]!.getAttribute('download')).toBe('spec.pdf')
    fireEvent.click(screen.getByRole('button', { name: 'Print' }))
    const frame = await waitFor(() => {
      const found = document.querySelector<HTMLIFrameElement>('iframe[data-print-frame]')
      expect(found).toBeTruthy()
      return found!
    })
    expect(frame.getAttribute('src')).toBe('blob:file')
    const print = vi.fn()
    Object.defineProperty(frame, 'contentWindow', { value: { print, focus: vi.fn() } })
    fireEvent.load(frame)
    expect(print).toHaveBeenCalled()
  })

  it('wraps its strip where it is narrow, so every tool stays in reach', async () => {
    render(<PdfPageViewer url="blob:spec" title="spec.pdf" load={loader()} />)
    await waitFor(() => expect(screen.getByText('of 4')).toBeTruthy())
    const strip = screen.getByRole('toolbar', { name: 'PDF tools' })
    expect(strip.className).toContain('flex-wrap')
    for (const name of ['Rotate', 'Print', 'Download'])
      expect(strip.contains(screen.getByRole('button', { name }))).toBe(true)
  })

  it('keeps a turned page’s thumbnail within the sidebar', async () => {
    const thumbs: { scale: number; rotation: number }[] = []
    render(
      <PdfPageViewer
        url="blob:spec"
        title="spec.pdf"
        sidebar
        load={loader((_page, canvas, scale, rotation) => {
          if (canvas.closest('nav')) thumbs.push({ scale, rotation })
        })}
      />,
    )
    await waitFor(() => expect(thumbs.some((thumb) => thumb.rotation === 0)).toBe(true))
    const upright = thumbs.find((thumb) => thumb.rotation === 0)!.scale
    expect(600 * upright).toBeLessThanOrEqual(PDF_THUMB_WIDTH_PX)
    fireEvent.click(screen.getByRole('button', { name: 'Rotate' }))
    await waitFor(() => expect(thumbs.some((thumb) => thumb.rotation === 90)).toBe(true))
    const turned = thumbs.find((thumb) => thumb.rotation === 90)!.scale
    expect(800 * turned).toBeLessThanOrEqual(PDF_THUMB_WIDTH_PX)
    expect(turned).toBeLessThan(upright)
  })

  it('draws a page’s note count in the agent’s colour when all its notes are the agent’s', async () => {
    render(
      <PdfPageViewer
        url="blob:spec"
        title="spec.pdf"
        sidebar
        load={loader()}
        noteCount={(page) => ({ page, mine: page === 2 ? 1 : 0, agent: page === 3 ? 2 : 0 })}
      />,
    )
    const mine = await screen.findByRole('button', { name: 'Page 2' })
    const agent = screen.getByRole('button', { name: 'Page 3' })
    expect(mine.querySelector('[data-note-count]')?.className).toContain('accent-primary')
    expect(agent.querySelector('[data-note-count]')?.textContent).toBe('2')
    expect(agent.querySelector('[data-note-count]')?.className).toContain('status-running')
    expect(
      screen.getByRole('button', { name: 'Page 1' }).querySelector('[data-note-count]'),
    ).toBeNull()
  })
})
