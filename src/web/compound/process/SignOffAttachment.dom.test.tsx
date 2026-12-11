import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AttachmentTile as AttachmentTileView } from '../../../headless/utils/attachmentPointingTypes'
import type { SignOffAttachmentMedia } from '../../../headless/utils/signOffAttachmentsTypes'
import type { TicketUpdateCardFile } from '../../../headless/utils/ticketUpdateTypes'
import SignOffAttachment from './SignOffAttachment'

const media = vi.hoisted(() => ({ current: { kind: 'file' } as SignOffAttachmentMedia }))
const contentUrl = vi.hoisted(() => ({ current: undefined as string | undefined }))

vi.mock('../../../headless/hooks/useSignOffAttachmentMedia', () => ({
  useSignOffAttachmentMedia: () => ({ media: media.current, videoSource: { video: vi.fn() } }),
}))
vi.mock('../../../headless/hooks/useReviewEvidenceMediaUrl', () => ({
  useReviewEvidenceMediaUrl: () => ({ url: contentUrl.current, loading: false, error: null }),
}))
vi.mock('../../../headless/hooks/useSignOffAttachmentText', () => ({
  useSignOffAttachmentText: (url: string | undefined) => (url ? `words at ${url}` : undefined),
}))
vi.mock('../files/ImageViewer', () => ({
  default: ({ src }: { src: string }) => <i>{`picture ${src}`}</i>,
}))
vi.mock('../files/PdfViewer', () => ({
  default: ({ src }: { src: string }) => <i>{`pdf ${src}`}</i>,
}))
vi.mock('../../primitives/FullScreenOverlay', () => ({
  FullScreenOverlay: ({
    isOpen,
    title,
    children,
  }: {
    isOpen: boolean
    title: string
    children: ReactNode
  }) => (isOpen ? <section aria-label={title}>{children}</section> : null),
}))
vi.mock('../chat/attachments/AttachmentCalloutPreview', () => ({
  default: ({ getPreviewUrl }: { getPreviewUrl?: (path: string) => Promise<string | null> }) => (
    <i>{getPreviewUrl ? 'callout preview' : 'callout icon'}</i>
  ),
}))
vi.mock('../chat/attachments/AttachmentPageFace', () => ({
  default: ({ url }: { url: string }) => <i>{`first page ${url}`}</i>,
}))
vi.mock('../chat/attachments/AttachmentTile', () => ({
  default: ({
    tile,
    pictureUrl,
    face,
    preview,
    pointing,
    onFullScreen,
    onRemove,
    corner,
    warning,
  }: {
    tile: AttachmentTileView
    pictureUrl?: string | null
    face?: ReactNode
    preview?: ReactNode
    pointing?: unknown
    onFullScreen: () => void
    onRemove?: () => void
    corner?: ReactNode
    warning?: string
  }) => (
    <figure aria-label={`tile ${tile.name}`}>
      {pictureUrl ? <i>{`image ${pictureUrl}`}</i> : null}
      {face ? <b>{face}</b> : null}
      {preview}
      <button onClick={onFullScreen}>{tile.fullScreen.label}</button>
      {tile.point || pointing ? <button>point</button> : null}
      {tile.remove && onRemove ? <button onClick={onRemove}>{tile.remove.label}</button> : null}
      {corner}
      {warning ? <span>{warning}</span> : null}
    </figure>
  ),
}))

const file = (name: string, kind: TicketUpdateCardFile['kind']): TicketUpdateCardFile => ({
  key: name,
  name,
  projectId: 'p1',
  evidenceId: `ev-${name}`,
  link: { kind: 'evidence', projectId: 'p1', evidenceId: `ev-${name}` },
  kind,
})

beforeEach(() => {
  media.current = { kind: 'file' }
  contentUrl.current = undefined
})
afterEach(cleanup)

const shown = (name: string) => screen.queryByLabelText(name, { selector: 'section' })

describe('web SignOffAttachment', () => {
  it('is the standard tile with pointing left out: no Point at it', () => {
    render(<SignOffAttachment file={file('email-render.png', 'image')} />)
    expect(screen.getByLabelText('tile email-render.png')).toBeTruthy()
    expect(screen.queryByText('point')).toBeNull()
    expect(screen.queryByText('Remove email-render.png')).toBeNull()
  })

  it('a picture shows on the tile and opens full screen in the image viewer', () => {
    media.current = { kind: 'image', url: 'https://files.test/render.png' }
    render(<SignOffAttachment file={file('email-render.png', 'image')} />)
    expect(screen.getByText('image https://files.test/render.png')).toBeTruthy()
    fireEvent.click(screen.getByText('email-render.png full screen'))
    expect(shown('email-render.png')?.textContent).toBe('picture https://files.test/render.png')
  })

  it('a recording plays full screen', () => {
    media.current = {
      kind: 'video',
      source: { url: 'https://files.test/run.mp4', expiresAt: '2999-01-01' },
    }
    render(<SignOffAttachment file={file('run.mp4', 'video')} />)
    expect(screen.getByText('callout preview')).toBeTruthy()
    fireEvent.click(screen.getByText('run.mp4 full screen'))
    expect(shown('run.mp4')?.querySelector('video')?.getAttribute('src')).toBe(
      'https://files.test/run.mp4',
    )
  })

  it('words show as they are, a PDF in the PDF viewer, a sound plays', () => {
    contentUrl.current = 'https://files.test/notes.txt'
    render(<SignOffAttachment file={file('notes.txt', 'text')} />)
    fireEvent.click(screen.getByText('notes.txt full screen'))
    expect(shown('notes.txt')?.textContent).toBe('words at https://files.test/notes.txt')
    cleanup()
    contentUrl.current = 'https://files.test/spec.pdf'
    render(<SignOffAttachment file={file('spec.pdf', 'pdf')} />)
    fireEvent.click(screen.getByText('spec.pdf full screen'))
    expect(shown('spec.pdf')?.textContent).toBe('pdf https://files.test/spec.pdf')
    cleanup()
    contentUrl.current = 'https://files.test/call.mp3'
    render(<SignOffAttachment file={file('call.mp3', 'audio')} />)
    fireEvent.click(screen.getByText('call.mp3 full screen'))
    expect(shown('call.mp3')?.querySelector('audio')?.getAttribute('src')).toBe(
      'https://files.test/call.mp3',
    )
  })

  it('a PDF shows its first page on the tile once its address is known, as a chat’s PDF does', () => {
    render(<SignOffAttachment file={file('spec.pdf', 'pdf')} />)
    expect(screen.queryByText(/^first page/)).toBeNull()
    cleanup()
    contentUrl.current = 'https://files.test/spec.pdf'
    render(<SignOffAttachment file={file('spec.pdf', 'pdf')} />)
    expect(screen.getByText('first page https://files.test/spec.pdf').closest('b')).toBeTruthy()
    cleanup()
    contentUrl.current = 'https://files.test/notes.txt'
    render(<SignOffAttachment file={file('notes.txt', 'text')} />)
    expect(screen.queryByText(/^first page/)).toBeNull()
  })

  it('a file it cannot show opens nothing, and its callout shows its icon until it can', () => {
    render(<SignOffAttachment file={file('data.bin', 'file')} />)
    expect(screen.getByText('callout icon')).toBeTruthy()
    fireEvent.click(screen.getByText('data.bin full screen'))
    expect(shown('data.bin')).toBeNull()
  })

  it('Remove is in its callout where the host takes files out; Attach rides in the corner', () => {
    const remove = vi.fn()
    render(
      <SignOffAttachment
        file={file('spec.pdf', 'pdf')}
        onRemove={remove}
        corner={<button>Attach spec.pdf</button>}
      />,
    )
    fireEvent.click(screen.getByText('Remove spec.pdf'))
    expect(remove).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Attach spec.pdf')).toBeTruthy()
  })

  it('one the message’s words do not cite is flagged under its name', () => {
    render(<SignOffAttachment file={file('spec.pdf', 'pdf')} uncited />)
    expect(screen.getByText('Not cited in the message')).toBeTruthy()
  })
})
