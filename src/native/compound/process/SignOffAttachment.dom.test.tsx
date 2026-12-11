import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AttachmentTile as AttachmentTileView } from '../../../headless/utils/attachmentPointingTypes'
import type { SignOffAttachmentMedia } from '../../../headless/utils/signOffAttachmentsTypes'
import type { TicketUpdateCardFile } from '../../../headless/utils/ticketUpdateTypes'
import SignOffAttachment from './SignOffAttachment'

const played: (string | null)[] = []
const openURL = vi.fn(async (_url: string) => true)
const media = vi.hoisted(() => ({ current: { kind: 'file' } as SignOffAttachmentMedia }))
const contentUrl = vi.hoisted(() => ({ current: undefined as string | undefined }))

vi.mock('react-native', () => ({
  View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  ScrollView: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children?: ReactNode }) => <span>{children}</span>,
  Linking: { openURL: (url: string) => openURL(url) },
}))
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../../headless/hooks/useSignOffAttachmentMedia', () => ({
  useSignOffAttachmentMedia: () => ({ media: media.current, videoSource: { video: vi.fn() } }),
}))
vi.mock('../../../headless/hooks/useReviewEvidenceMediaUrl', () => ({
  useReviewEvidenceMediaUrl: () => ({ url: contentUrl.current, loading: false, error: null }),
}))
vi.mock('../../../headless/hooks/useSignOffAttachmentText', () => ({
  useSignOffAttachmentText: (url: string | undefined) => (url ? `words at ${url}` : undefined),
}))
vi.mock('../chat/signoff/MediaHostContext', () => ({
  useMediaHost: () => ({ renderVideo: (url: string) => <i>{`video ${url}`}</i> }),
}))
vi.mock('../files/ImageViewer', () => ({
  default: ({ uri }: { uri: string }) => <i>{`picture ${uri}`}</i>,
}))
vi.mock('../../primitives/FullScreenOverlay', () => ({
  default: ({
    isOpen,
    title,
    children,
  }: {
    isOpen: boolean
    title: string
    children: ReactNode
  }) => (isOpen ? <section aria-label={title}>{children}</section> : null),
}))
vi.mock('../chat/attachments/AttachmentTile', () => ({
  default: ({
    tile,
    imageSource,
    pageSource,
    onOpen,
    onPointAt,
    onRemove,
    actions,
    warning,
    getPlayUri,
  }: {
    tile: AttachmentTileView
    imageSource?: { uri: string }
    pageSource?: { uri: string }
    getPlayUri?: () => Promise<string | null>
    onOpen: () => void
    onPointAt?: () => void
    onRemove?: () => void
    actions?: ReactNode
    warning?: string
  }) => (
    <figure aria-label={`tile ${tile.name}`}>
      {imageSource ? <i>{`image ${imageSource.uri}`}</i> : null}
      {pageSource ? <i>{`page ${pageSource.uri}`}</i> : null}
      <button onClick={onOpen}>{tile.fullScreen.label}</button>
      {getPlayUri ? (
        <button onClick={() => void getPlayUri().then((uri) => played.push(uri))}>
          {`plays ${tile.plays?.kind}`}
        </button>
      ) : null}
      {tile.point || onPointAt ? <button>point</button> : null}
      {tile.remove && onRemove ? <button onClick={onRemove}>{tile.remove.label}</button> : null}
      {actions}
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
  openURL.mockClear()
  played.length = 0
})
afterEach(cleanup)

describe('native SignOffAttachment', () => {
  it('is the standard tile with pointing left out: no Point at it', () => {
    const view = render(<SignOffAttachment file={file('email-render.png', 'image')} />)
    expect(view.getByLabelText('tile email-render.png')).toBeTruthy()
    expect(view.queryByText('point')).toBeNull()
    expect(view.queryByText('Remove email-render.png')).toBeNull()
  })

  it('a picture shows on the tile and opens full screen in the image viewer', () => {
    media.current = { kind: 'image', url: 'https://files.test/render.png' }
    const view = render(<SignOffAttachment file={file('email-render.png', 'image')} />)
    expect(view.getByText('image https://files.test/render.png')).toBeTruthy()
    fireEvent.click(view.getByText('email-render.png full screen'))
    const shown = view.getByLabelText('email-render.png', { selector: 'section' })
    expect(shown.textContent).toBe('picture https://files.test/render.png')
  })

  it('a PDF shows its first page on the tile, from its signed address with page=1', () => {
    contentUrl.current =
      'https://api.test/api/v1/projects/p1/review-evidence/ev/content?mediaToken=t'
    const view = render(<SignOffAttachment file={file('spec.pdf', 'pdf')} />)
    expect(
      view.getByText(
        'page https://api.test/api/v1/projects/p1/review-evidence/ev/content?mediaToken=t&page=1',
      ),
    ).toBeTruthy()
  })

  it('a PDF keeps its icon until its address is signed, and other files never take a page', () => {
    const waiting = render(<SignOffAttachment file={file('spec.pdf', 'pdf')} />)
    expect(waiting.queryByText(/^page /)).toBeNull()
    cleanup()
    contentUrl.current = 'https://api.test/content?mediaToken=t'
    const words = render(<SignOffAttachment file={file('notes.txt', 'text')} />)
    expect(words.queryByText(/^page /)).toBeNull()
  })

  it('a recording plays in the host’s player, full screen', () => {
    media.current = {
      kind: 'video',
      source: { url: 'https://files.test/run.mp4', expiresAt: '2999-01-01' },
    } as SignOffAttachmentMedia
    const view = render(<SignOffAttachment file={file('run.mp4', 'video')} />)
    fireEvent.click(view.getByText('run.mp4 full screen'))
    expect(view.getByText('video https://files.test/run.mp4')).toBeTruthy()
  })

  it('words show as they are; a PDF opens in the device’s own viewer', () => {
    contentUrl.current = 'https://files.test/notes.txt'
    const words = render(<SignOffAttachment file={file('notes.txt', 'text')} />)
    fireEvent.click(words.getByText('notes.txt full screen'))
    expect(words.getByText('words at https://files.test/notes.txt')).toBeTruthy()
    cleanup()
    contentUrl.current = 'https://files.test/spec.pdf'
    const pdf = render(<SignOffAttachment file={file('spec.pdf', 'pdf')} />)
    fireEvent.click(pdf.getByText('spec.pdf full screen'))
    expect(openURL).toHaveBeenCalledWith('https://files.test/spec.pdf')
    expect(pdf.queryByLabelText('spec.pdf', { selector: 'section' })).toBeNull()
  })

  it('Remove is in its callout where the host takes files out; Attach rides in the corner', () => {
    const remove = vi.fn()
    const view = render(
      <SignOffAttachment
        file={file('spec.pdf', 'pdf')}
        onRemove={remove}
        actions={<button>Attach spec.pdf</button>}
      />,
    )
    fireEvent.click(view.getByText('Remove spec.pdf'))
    expect(remove).toHaveBeenCalledTimes(1)
    expect(view.getByText('Attach spec.pdf')).toBeTruthy()
  })

  it('one the message’s words do not cite is flagged under its name', () => {
    const view = render(<SignOffAttachment file={file('spec.pdf', 'pdf')} uncited />)
    expect(view.getByText('Not cited in the message')).toBeTruthy()
  })
  it('a recording or a sound plays in its callout from its signed address; other files do not', async () => {
    media.current = {
      kind: 'video',
      source: { url: 'https://files.test/run.mp4', expiresAt: '2999-01-01' },
    } as SignOffAttachmentMedia
    const video = render(<SignOffAttachment file={file('run.mp4', 'video')} />)
    fireEvent.click(video.getByText('plays video'))
    await waitFor(() => expect(played).toEqual(['https://files.test/run.mp4']))
    cleanup()
    played.length = 0
    media.current = { kind: 'file' }
    contentUrl.current = 'https://files.test/call.mp3'
    const sound = render(<SignOffAttachment file={file('call.mp3', 'audio')} />)
    fireEvent.click(sound.getByText('plays audio'))
    await waitFor(() => expect(played).toEqual(['https://files.test/call.mp3']))
    cleanup()
    contentUrl.current = 'https://files.test/notes.txt'
    const words = render(<SignOffAttachment file={file('notes.txt', 'text')} />)
    expect(words.queryByText(/^plays /)).toBeNull()
  })
})
