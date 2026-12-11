import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { attachmentTileOf } from '../../../../headless/utils/attachmentTile'
import type { PdfPagesLoader } from '../../files/pdfPageViewerTypes'
import { PdfPagesProvider } from '../../files/PdfPagesContext'
import AttachmentCalloutPreview from './AttachmentCalloutPreview'
import {
  ATTACHMENT_CALLOUT_LINES,
  ATTACHMENT_CALLOUT_PAGE_WIDTH_PX,
} from './attachmentTileConstants'

const DIR = '.factory/attachments/d'
const tile = (name: string) =>
  attachmentTileOf(`${DIR}/${name}`, { pointing: false, removable: false })
const read = (url: string | null) => vi.fn(async () => url)

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve())
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('AttachmentCalloutPreview', () => {
  it('shows the tile’s icon until it can read the file', () => {
    const { container } = render(<AttachmentCalloutPreview tile={tile('0a-notes.md')} />)
    expect(container.querySelector('[data-callout-preview]')).toBeNull()
    expect(container.querySelector('svg')).toBeTruthy()
  })

  it('draws a PDF’s first page at the callout’s width', async () => {
    const draw = vi.fn(async () => {})
    const load: PdfPagesLoader = async () => ({
      model: { pageSizes: async () => [{ width: 536, height: 700 }] } as never,
      render: draw,
      destroy: () => {},
    })
    const { container } = render(
      <PdfPagesProvider load={load}>
        <AttachmentCalloutPreview tile={tile('0a-spec.pdf')} getPreviewUrl={read('blob:pdf')} />
      </PdfPagesProvider>,
    )
    await waitFor(() => expect(draw).toHaveBeenCalled())
    expect(draw.mock.calls[0]).toEqual([
      1,
      expect.any(HTMLCanvasElement),
      ATTACHMENT_CALLOUT_PAGE_WIDTH_PX / 536,
      0,
    ])
    expect(container.querySelector('[data-callout-preview="page"] canvas')).toBeTruthy()
  })

  it('keeps the icon for a PDF with no page drawer, or one that fails', async () => {
    const { container } = render(
      <AttachmentCalloutPreview tile={tile('0a-spec.pdf')} getPreviewUrl={read('blob:pdf')} />,
    )
    await Promise.resolve()
    expect(container.querySelector('canvas')).toBeNull()
    cleanup()
    const failing = render(
      <PdfPagesProvider load={() => Promise.reject(new Error('bad'))}>
        <AttachmentCalloutPreview tile={tile('0a-spec.pdf')} getPreviewUrl={read('blob:pdf')} />
      </PdfPagesProvider>,
    )
    await waitFor(() => expect(failing.container.querySelector('canvas')).toBeNull())
  })

  it('shows a text document’s first lines', async () => {
    const body = Array.from({ length: 30 }, (_, index) => `line ${index + 1}`).join('\n')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ text: async () => body })),
    )
    const { container } = render(
      <AttachmentCalloutPreview tile={tile('0a-notes.md')} getPreviewUrl={read('blob:md')} />,
    )
    await waitFor(() =>
      expect(container.querySelector('[data-callout-preview="lines"]')).toBeTruthy(),
    )
    const lines = container
      .querySelector('[data-callout-preview="lines"]')!
      .textContent!.split('\n')
    expect(lines).toHaveLength(ATTACHMENT_CALLOUT_LINES)
    expect(lines[0]).toBe('line 1')
  })

  it('draws an HTML file’s page with no scripts', async () => {
    const html = render(
      <AttachmentCalloutPreview tile={tile('0a-landing.html')} getPreviewUrl={read('blob:h')} />,
    )
    await waitFor(() => expect(html.container.querySelector('iframe')).toBeTruthy())
    const frame = html.container.querySelector('iframe')!
    expect(frame.getAttribute('sandbox')).toBe('')
    expect(frame.getAttribute('src')).toBe('blob:h')
  })

  it('plays a video in place over its poster, a press pausing it, Full screen left to the tile', async () => {
    const get = read('blob:v')
    const { container } = render(
      <AttachmentCalloutPreview
        tile={tile('0a-run.mp4')}
        getPreviewUrl={get}
        posterUrl="blob:poster"
      />,
    )
    expect(container.querySelector('img')?.getAttribute('src')).toBe('blob:poster')
    await waitFor(() =>
      expect(container.querySelector('video')?.getAttribute('src')).toBe('blob:v'),
    )
    expect(get).toHaveBeenCalledWith(`${DIR}/0a-run.mp4`)
    expect(container.querySelector('video')?.getAttribute('poster')).toBe('blob:poster')
    expect(screen.getByRole('button', { name: /^(Play|Pause) 0a-run\.mp4$/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /full screen/ })).toBeNull()
  })

  it('plays a sound in place; with no address, its icon', async () => {
    const { container } = render(
      <AttachmentCalloutPreview tile={tile('0a-call.m4a')} getPreviewUrl={read('blob:a')} />,
    )
    await waitFor(() =>
      expect(container.querySelector('audio')?.getAttribute('src')).toBe('blob:a'),
    )
    cleanup()
    const none = render(<AttachmentCalloutPreview tile={tile('0a-call.m4a')} />)
    expect(none.container.querySelector('audio')).toBeNull()
    expect(none.container.querySelector('svg')).toBeTruthy()
  })
})
