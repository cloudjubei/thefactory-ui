import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AttachmentImageSource } from './attachments/attachmentViewerTypes'
import { ChatAttachmentsProvider } from './attachments/ChatAttachmentsContext'
import type { ChatVideoAttachments } from '../../../headless/utils/videoAttachmentTypes'
import MessageFiles from './MessageFiles'

vi.mock('react-native', async () => (await import('./appNoteTestMocks')).appNoteReactNativeMock)
vi.mock('./AttachmentFileChip', () => ({ default: () => null }))
vi.mock('./ChatFileSaveButton', () => ({ default: () => null }))
vi.mock('./ChatVideoAttachment', () => ({
  default: ({ path }: { path: string }) => <video aria-label={`card ${path}`} />,
}))
vi.mock('./attachments/ChatVideoTile', () => ({
  default: ({ tile, onPointAt }: { tile: { name: string }; onPointAt?: () => void }) => (
    <figure aria-label={`video tile ${tile.name}`} data-points={onPointAt ? 'yes' : 'no'} />
  ),
}))
vi.mock('./SentImageAttachment', () => ({ default: () => null }))
vi.mock('./attachments/AttachmentTile', () => ({
  default: ({
    tile,
    imageSource,
    pageSource,
  }: {
    tile: { name: string }
    imageSource?: AttachmentImageSource
    pageSource?: AttachmentImageSource
  }) => (
    <figure aria-label={tile.name}>
      {imageSource ? <i>{`image ${imageSource.uri}`}</i> : null}
      {pageSource ? <i>{`page ${pageSource.uri}`}</i> : null}
    </figure>
  ),
}))

afterEach(cleanup)

const PDF = '.factory/attachments/7f/0a1b2d-pricing-spec.pdf'
const SHOT = '.factory/attachments/7f/0a1b2e-shot.png'
const VIDEO = '.factory/attachments/7f/0a1b31-signup-run.mp4'
const CHAT = { context: { type: 'PROJECT', projectId: 'acme' } } as ChatVideoAttachments

const VIEWING = { onOpen: vi.fn(), onOpenNote: vi.fn(), pageNow: '' }

describe('native MessageFiles', () => {
  it('hands a PDF’s tile its first page and an image’s tile its picture, as the host reads them', () => {
    const view = render(
      <ChatAttachmentsProvider value={VIEWING}>
        <MessageFiles
          paths={[PDF, SHOT]}
          align="end"
          images={{
            sourceOf: (path) => ({ uri: `raw:${path}` }),
            pageSourceOf: (path, page) => ({ uri: `page${page}:${path}` }),
          }}
        />
      </ChatAttachmentsProvider>,
    )
    expect(view.getByText(`page page1:${PDF}`)).toBeTruthy()
    expect(view.getByText(`image raw:${SHOT}`)).toBeTruthy()
    expect(view.queryByText(`page page1:${SHOT}`)).toBeNull()
  })

  it('a host that reads no pages gives the PDF’s tile none', () => {
    const view = render(
      <ChatAttachmentsProvider value={VIEWING}>
        <MessageFiles
          paths={[PDF]}
          align="end"
          images={{ sourceOf: (path) => ({ uri: `raw:${path}` }) }}
        />
      </ChatAttachmentsProvider>,
    )
    expect(view.queryByText(/^page /)).toBeNull()
  })

  it('shows a video as the standard tile with its poster where the chat opens its files', () => {
    const view = render(
      <ChatAttachmentsProvider value={{ ...VIEWING, pointing: { onPointAt: vi.fn() } }}>
        <MessageFiles paths={[VIDEO]} align="end" videoAttachments={CHAT} />
      </ChatAttachmentsProvider>,
    )
    expect(view.getByLabelText('video tile signup-run.mp4').getAttribute('data-points')).toBe('yes')
    expect(view.queryByLabelText(`card ${VIDEO}`)).toBeNull()
  })

  it('keeps the video card where the chat opens no files', () => {
    const view = render(<MessageFiles paths={[VIDEO]} align="end" videoAttachments={CHAT} />)
    expect(view.getByLabelText(`card ${VIDEO}`)).toBeTruthy()
    expect(view.queryByLabelText('video tile signup-run.mp4')).toBeNull()
  })
})
