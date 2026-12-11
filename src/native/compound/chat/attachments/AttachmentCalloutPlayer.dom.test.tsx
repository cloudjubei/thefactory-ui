import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { attachmentTileOf } from '../../../../headless/utils/attachmentTile'
import type { InlineVideo, InlineVideoHandle } from '../signoff/signoffTypes'
import AttachmentCalloutPlayer from './AttachmentCalloutPlayer'

const host = vi.hoisted(() => ({
  render: undefined as ((video: InlineVideo) => unknown) | undefined,
}))

vi.mock(
  'react-native',
  async () => (await import('./attachmentTestMocks')).attachmentReactNativeMock,
)
vi.mock('../signoff/MediaHostContext', () => ({
  useMediaHost: () => (host.render ? { renderInlineVideo: host.render } : {}),
}))
vi.mock('../../../icons', () => ({
  IconPlay: () => null,
  IconVolume: () => null,
  IconVolumeOff: () => null,
}))
vi.mock('../../files/FileTypeIcon', () => ({ default: () => null }))

const playsOf = (path: string) =>
  attachmentTileOf(path, { pointing: false, removable: false }).plays!

afterEach(() => {
  cleanup()
  host.render = undefined
})

function hostPlayer(handle: InlineVideoHandle) {
  const seen: InlineVideo[] = []
  host.render = (video) => {
    seen.push(video)
    video.handleRef.current = handle
    return <i>{`playing ${video.uri}`}</i>
  }
  return seen
}

describe('native AttachmentCalloutPlayer', () => {
  it('plays the file in the host’s player, its controls left out, and a press pauses and plays it', async () => {
    const handle = { enterFullscreen: vi.fn(), pause: vi.fn(), play: vi.fn() }
    const seen = hostPlayer(handle)
    const view = render(
      <AttachmentCalloutPlayer
        getUri={async () => 'https://media/run.mp4'}
        plays={playsOf('0a-run.mp4')}
        fallback={<i>poster</i>}
      />,
    )
    expect(view.getByText('poster')).toBeTruthy()
    expect(await view.findByText('playing https://media/run.mp4')).toBeTruthy()
    expect(seen[0]?.controls).toBe(false)
    act(() => seen[0]!.onPlayingChange(true))
    fireEvent.click(view.getByLabelText('Pause 0a-run.mp4'))
    expect(handle.pause).toHaveBeenCalledTimes(1)
    act(() => seen[0]!.onPlayingChange(false))
    fireEvent.click(view.getByLabelText('Play 0a-run.mp4'))
    expect(handle.play).toHaveBeenCalledTimes(1)
  })

  it('plays on from where it stands with a host player that only seeks', async () => {
    const handle = { enterFullscreen: vi.fn(), seek: vi.fn(), time: () => 4.5 }
    hostPlayer(handle)
    const view = render(
      <AttachmentCalloutPlayer
        getUri={async () => 'https://media/call.mp3'}
        plays={playsOf('call.mp3')}
        fallback={<i>icon</i>}
      />,
    )
    await view.findByText('playing https://media/call.mp3')
    fireEvent.click(view.getByLabelText('Play call.mp3'))
    expect(handle.seek).toHaveBeenCalledWith(4.5)
  })

  it('keeps its picture with no address or no player in the host', async () => {
    hostPlayer({ enterFullscreen: vi.fn() })
    const none = render(
      <AttachmentCalloutPlayer
        getUri={async () => null}
        plays={playsOf('0a-run.mp4')}
        fallback={<i>poster</i>}
      />,
    )
    await act(async () => {})
    expect(none.getByText('poster')).toBeTruthy()
    expect(none.queryByLabelText('Play 0a-run.mp4')).toBeNull()
    cleanup()
    host.render = undefined
    const bare = render(
      <AttachmentCalloutPlayer
        getUri={async () => 'https://media/run.mp4'}
        plays={playsOf('0a-run.mp4')}
        fallback={<i>poster</i>}
      />,
    )
    await act(async () => {})
    expect(bare.getByText('poster')).toBeTruthy()
  })
  it('starts muted in the host’s player; its corner button sounds it without pausing', async () => {
    const handle = { enterFullscreen: vi.fn(), pause: vi.fn(), play: vi.fn() }
    const seen = hostPlayer(handle)
    const view = render(
      <AttachmentCalloutPlayer
        getUri={async () => 'https://media/run.mp4'}
        plays={playsOf('0a-run.mp4')}
        fallback={<i>poster</i>}
      />,
    )
    await view.findByText('playing https://media/run.mp4')
    expect(seen.at(-1)?.muted).toBe(true)
    fireEvent.click(view.getByLabelText('Unmute 0a-run.mp4'))
    expect(seen.at(-1)?.muted).toBe(false)
    fireEvent.click(view.getByLabelText('Mute 0a-run.mp4'))
    expect(seen.at(-1)?.muted).toBe(true)
    expect(handle.pause).not.toHaveBeenCalled()
    expect(handle.play).not.toHaveBeenCalled()
  })
})
