import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { attachmentTileOf } from '../../../../headless/utils/attachmentTile'
import type { ChatVideoAttachments } from '../../../../headless/utils/videoAttachmentTypes'
import ChatVideoTile from './ChatVideoTile'

const played: (string | null)[] = []
const digestOf = vi.fn()
const mediaOf = vi.fn()

vi.mock('../../../../headless/hooks/useVideoDigest', () => ({
  useVideoDigest: (...args: unknown[]) => digestOf(...args),
}))
vi.mock('../../../../headless/hooks/useChatVideoMedia', () => ({
  useChatVideoMedia: (...args: unknown[]) => mediaOf(...args),
}))
vi.mock('./AttachmentTile', () => ({
  default: ({
    tile,
    posterUrl,
    getPlayUri,
  }: {
    tile: { name: string }
    posterUrl?: string | null
    getPlayUri?: () => Promise<string | null>
  }) => (
    <figure aria-label={tile.name}>
      {posterUrl ? <i>{`poster ${posterUrl}`}</i> : null}
      {getPlayUri ? (
        <button onClick={() => void getPlayUri().then((uri) => played.push(uri))}>read</button>
      ) : null}
    </figure>
  ),
}))

afterEach(() => {
  cleanup()
  digestOf.mockReset()
  mediaOf.mockReset()
})

const VIDEO = '.factory/attachments/7f/0a1b31-signup-run.mp4'
const CHAT = { context: { type: 'PROJECT', projectId: 'acme' } } as ChatVideoAttachments
const TILE = attachmentTileOf(VIDEO, { pointing: false, removable: false })

describe('native ChatVideoTile', () => {
  it('gives the standard tile the poster its digest made, read for this chat and file', () => {
    digestOf.mockReturnValue({ digest: { status: 'ready', poster: 'stills/0.jpg' } })
    mediaOf.mockReturnValue({ stillUrl: 'https://files.test/still.jpg', source: {} })
    const view = render(<ChatVideoTile chat={CHAT} tile={TILE} onOpen={vi.fn()} />)
    expect(view.getByText('poster https://files.test/still.jpg')).toBeTruthy()
    expect(digestOf).toHaveBeenCalledWith(CHAT, VIDEO)
    expect(mediaOf.mock.calls[0]?.slice(0, 2)).toEqual([CHAT, VIDEO])
  })

  it('shows the tile with no poster until there is one', () => {
    digestOf.mockReturnValue({ digest: undefined })
    mediaOf.mockReturnValue({ stillUrl: null, source: {} })
    const view = render(<ChatVideoTile chat={CHAT} tile={TILE} onOpen={vi.fn()} />)
    expect(view.getByLabelText('signup-run.mp4')).toBeTruthy()
    expect(view.queryByText(/^poster /)).toBeNull()
  })
  it('plays it in its callout from the chat’s own signed address', async () => {
    digestOf.mockReturnValue({ digest: undefined })
    const video = vi.fn(async () => ({ url: 'https://files.test/run.mp4?sig', expiresAt: 'x' }))
    mediaOf.mockReturnValue({ stillUrl: null, source: { video } })
    const view = render(<ChatVideoTile chat={CHAT} tile={TILE} onOpen={vi.fn()} />)
    fireEvent.click(view.getByText('read'))
    await waitFor(() => expect(played).toEqual(['https://files.test/run.mp4?sig']))
    played.length = 0
    video.mockResolvedValueOnce(null as never)
    fireEvent.click(view.getByText('read'))
    await waitFor(() => expect(played).toEqual([null]))
  })
})
