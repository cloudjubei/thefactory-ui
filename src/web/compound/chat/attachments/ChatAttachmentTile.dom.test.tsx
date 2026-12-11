import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { attachmentFileOf } from '../../../../headless/utils/attachmentPointing'
import type { PdfPagesLoader } from '../../files/pdfPageViewerTypes'
import { PdfPagesProvider } from '../../files/PdfPagesContext'
import { ATTACHMENT_TILE_PAGE_WIDTH_PX } from './attachmentTileConstants'
import ChatAttachmentTile, { ChatVideoTile } from './ChatAttachmentTile'
import type { ChatFileViewing } from './chatFileViewingTypes'

const lease = vi.hoisted(() => ({
  video: vi.fn(async () => ({ url: 'https://media/signup-run.mp4?sig', expiresAt: '2999-01-01' })),
}))

vi.mock('../../../../headless/hooks/useVideoDigest', () => ({
  useVideoDigest: () => ({ digest: undefined }),
}))
vi.mock('../../../../headless/hooks/useChatVideoMedia', () => ({
  useChatVideoMedia: () => ({ stillUrl: 'https://media/still.jpg', source: lease }),
}))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const DIR = '.factory/attachments/d'
const VIDEO = `${DIR}/0a1b31-signup-run.mp4`
const MD = `${DIR}/0a1b2e-pricing-notes.md`
const PDF = `${DIR}/0a1b2d-pricing-spec.pdf`

function viewing(pointing: boolean): ChatFileViewing {
  return {
    onOpen: vi.fn(),
    ...(pointing ? { pointing: { onPointAt: vi.fn() } } : {}),
  }
}

describe('ChatAttachmentTile', () => {
  it('shows a video as the standard tile: Point at it before Full screen, and Remove in the composer', () => {
    const chat = viewing(true)
    const onRemove = vi.fn()
    render(<ChatAttachmentTile path={VIDEO} viewing={chat} onRemove={onRemove} calloutOpen />)
    const callout = screen.getByRole('tooltip')
    expect(
      [...callout.querySelectorAll('button')].map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Point at signup-run.mp4', 'signup-run.mp4 full screen', 'Remove signup-run.mp4'])
    fireEvent.click(screen.getByRole('button', { name: 'Point at signup-run.mp4' }))
    expect(chat.pointing?.onPointAt).toHaveBeenCalledWith(attachmentFileOf(VIDEO))
    fireEvent.click(screen.getAllByRole('button', { name: 'signup-run.mp4 full screen' })[0]!)
    expect(chat.onOpen).toHaveBeenCalledWith(attachmentFileOf(VIDEO))
    fireEvent.click(screen.getByRole('button', { name: 'Remove signup-run.mp4' }))
    expect(onRemove).toHaveBeenCalled()
  })

  it('has no Point at it where the chat points at nothing', () => {
    render(<ChatAttachmentTile path={VIDEO} viewing={viewing(false)} calloutOpen />)
    expect(screen.queryByRole('button', { name: /^Point at/ })).toBeNull()
    expect(screen.getAllByRole('button', { name: 'signup-run.mp4 full screen' }).length).toBe(2)
  })

  it('shows a text document’s first lines larger in its callout', async () => {
    const getPreviewUrl = vi.fn(async () => 'blob:md')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('# Pricing\n\nAnnual plans.')),
    )
    render(
      <ChatAttachmentTile
        path={MD}
        viewing={viewing(true)}
        getPreviewUrl={getPreviewUrl}
        calloutOpen
      />,
    )
    await waitFor(() => expect(screen.getByText(/Annual plans\./)).toBeTruthy())
    expect(getPreviewUrl).toHaveBeenCalledWith(MD)
    vi.unstubAllGlobals()
  })

  it('shows a PDF’s first page on the tile itself, not its icon', async () => {
    const draw = vi.fn(async () => {})
    const load: PdfPagesLoader = async () => ({
      model: { pageSizes: async () => [{ width: 612, height: 792 }] } as never,
      render: draw,
      destroy: () => {},
    })
    const { container } = render(
      <PdfPagesProvider load={load}>
        <ChatAttachmentTile
          path={PDF}
          viewing={viewing(true)}
          getPreviewUrl={async () => 'blob:pdf'}
        />
      </PdfPagesProvider>,
    )
    await waitFor(() => expect(draw).toHaveBeenCalled())
    expect(draw.mock.calls[0]).toEqual([
      1,
      expect.any(HTMLCanvasElement),
      ATTACHMENT_TILE_PAGE_WIDTH_PX / 612,
      0,
    ])
    const face = container.querySelector('button[aria-label="pricing-spec.pdf full screen"]')!
    expect(face.querySelector('[data-tile-face="page"] canvas')).toBeTruthy()
  })

  it('keeps a PDF’s icon on the tile where its page cannot be drawn', async () => {
    const getPreviewUrl = vi.fn(async () => 'blob:pdf')
    const { container } = render(
      <ChatAttachmentTile path={PDF} viewing={viewing(true)} getPreviewUrl={getPreviewUrl} />,
    )
    await waitFor(() => expect(getPreviewUrl).toHaveBeenCalledWith(PDF))
    expect(container.querySelector('[data-tile-face="page"]')).toBeNull()
    const face = container.querySelector('button[aria-label="pricing-spec.pdf full screen"]')!
    expect(face.querySelectorAll('svg').length).toBe(2)
  })
  it('plays a chat’s video in its callout from the chat’s own address, over its poster', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve())
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
    const getPreviewUrl = vi.fn(async () => 'blob:whole-file')
    const { container } = render(
      <ChatVideoTile
        path={VIDEO}
        viewing={viewing(true)}
        getPreviewUrl={getPreviewUrl}
        chat={{ context: { type: 'GENERAL' } as never }}
        calloutOpen
      />,
    )
    const callout = screen.getByRole('tooltip')
    await waitFor(() =>
      expect(callout.querySelector('video')?.getAttribute('src')).toBe(
        'https://media/signup-run.mp4?sig',
      ),
    )
    expect(callout.querySelector('video')?.getAttribute('poster')).toBe('https://media/still.jpg')
    expect(getPreviewUrl).not.toHaveBeenCalled()
    expect(
      [...callout.querySelectorAll('button')].map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      'Play signup-run.mp4',
      'Unmute signup-run.mp4',
      'Point at signup-run.mp4',
      'signup-run.mp4 full screen',
    ])
    expect(container.querySelector('[data-attachment-tile]')).toBeTruthy()
  })
})
