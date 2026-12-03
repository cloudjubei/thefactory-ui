import { cleanup, fireEvent, render, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EvidenceTile } from '../../../../headless'

const grant = vi.hoisted(() => ({ url: 'https://media.test/video?grant=one' }))
vi.mock('../../../../headless', async () => {
  const scrubber = await import('../../../../headless/utils/walkthroughScrubber')
  const copy = await import('../../../../headless/utils/walkthroughScrubberConstants')
  return {
    useReviewEvidenceMediaUrl: () => ({ url: grant.url, loading: false }),
    VIDEO_PAIRS_COPY: {},
    ...scrubber,
    ...copy,
  }
})
import WalkthroughTab from './WalkthroughTab'

const tile: EvidenceTile = {
  caption: 'Recording',
  ref: {
    id: 'video',
    runId: 'run',
    projectId: 'project',
    kind: 'recording',
    path: 'video.mp4',
    mediaType: 'video/mp4',
    bytes: 100,
    createdAt: 0,
  },
}
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  grant.url = 'https://media.test/video?grant=one'
})

describe('WalkthroughTab signed URL rotation', () => {
  it.each([true, false])(
    'preserves playhead and playing=%s through source-reset events',
    (playing) => {
      const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
      const props = { projectId: 'project', recordings: [tile] }
      const { container, rerender } = render(<WalkthroughTab {...props} />)
      const video = container.querySelector('video')!
      fireEvent.loadedMetadata(video)
      video.currentTime = 37
      fireEvent.timeUpdate(video)
      fireEvent.play(video)
      if (!playing) fireEvent.pause(video)
      play.mockClear()

      grant.url = 'https://media.test/video?grant=two'
      rerender(<WalkthroughTab {...props} />)
      expect(video.src).toBe(grant.url)
      // The browser resets the transport when src changes, not a user pause/seek.
      video.currentTime = 0
      fireEvent.pause(video)
      fireEvent.timeUpdate(video)
      fireEvent.emptied(video)
      fireEvent.loadedMetadata(video)
      expect(video.currentTime).toBe(37)
      fireEvent.pause(video)
      fireEvent.timeUpdate(video)
      expect(play).not.toHaveBeenCalled()
      fireEvent.seeked(video)
      expect(play).toHaveBeenCalledTimes(playing ? 1 : 0)

      // Normal user interaction after restoration is tracked for the next grant.
      fireEvent.pause(video)
      video.currentTime = 52
      fireEvent.timeUpdate(video)
      grant.url = 'https://media.test/video?grant=three'
      rerender(<WalkthroughTab {...props} />)
      video.currentTime = 0
      fireEvent.pause(video)
      fireEvent.timeUpdate(video)
      fireEvent.loadedMetadata(video)
      expect(video.currentTime).toBe(52)
      play.mockClear()
      fireEvent.seeked(video)
      expect(play).not.toHaveBeenCalled()
    },
  )

  it('keeps the reached beat when a new grant resets the playhead', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    const props = {
      projectId: 'project',
      recordings: [
        {
          ...tile,
          ref: {
            ...tile.ref,
            beats: [
              { atSec: 0, label: 'Opens the chats list' },
              { atSec: 12, label: 'Scrolls back' },
            ],
          },
        },
      ],
    }
    const { container, rerender } = render(<WalkthroughTab {...props} />)
    const video = container.querySelector('video')!
    fireEvent.loadedMetadata(video)
    Object.defineProperty(video, 'duration', { configurable: true, value: 40 })
    video.currentTime = 12
    fireEvent.timeUpdate(video)
    const scrubber = () => container.querySelector('[role="slider"]')!
    expect(scrubber().getAttribute('aria-valuetext')).toBe('00:12 of 00:40, Scrolls back')
    expect(scrubber().getAttribute('aria-valuenow')).toBe('12')

    grant.url = 'https://media.test/video?grant=two'
    rerender(<WalkthroughTab {...props} />)
    expect(video.src).toBe(grant.url)
    // The browser resets the transport when src changes. That 0 is not a seek.
    video.currentTime = 0
    fireEvent.pause(video)
    fireEvent.timeUpdate(video)
    fireEvent.durationChange(video)
    expect(scrubber().getAttribute('aria-valuetext')).toBe('00:12 of 00:40, Scrolls back')
    expect(scrubber().getAttribute('aria-valuenow')).toBe('12')
    expect(video.currentTime).toBe(0)

    fireEvent.loadedMetadata(video)
    expect(video.currentTime).toBe(12)
    expect(scrubber().getAttribute('aria-valuenow')).toBe('12')
    fireEvent.seeked(video)
    video.currentTime = 20
    fireEvent.timeUpdate(video)
    expect(scrubber().getAttribute('aria-valuetext')).toBe('00:20 of 00:40, Scrolls back')
    expect(scrubber().getAttribute('aria-valuenow')).toBe('20')
  })

  it('lists filed beats in time order and plays from the one that is pressed', () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    const { container } = render(
      <WalkthroughTab
        projectId="project"
        recordings={[
          {
            ...tile,
            ref: {
              ...tile.ref,
              beats: [
                { atSec: 28, label: 'Saves the change' },
                { atSec: 0, label: 'Opens the chats list' },
                { atSec: 12, label: 'Scrolls back' },
              ],
            },
          },
        ]}
      />,
    )
    expect(
      [...container.querySelectorAll('button')].flatMap((button) => {
        const name = button.getAttribute('aria-label') ?? ''
        return name.startsWith('Play from ') ? [name] : []
      }),
    ).toEqual([
      'Play from 00:00: Opens the chats list',
      'Play from 00:12: Scrolls back',
      'Play from 00:28: Saves the change',
    ])
    const video = container.querySelector('video')!
    fireEvent.click(container.querySelector('[aria-label="Play from 00:12: Scrolls back"]')!)
    expect(video.currentTime).toBe(12)
    expect(play).toHaveBeenCalledTimes(1)
  })

  it('steps the scrubber once the recording’s length is known', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    const { container } = render(
      <WalkthroughTab
        projectId="project"
        recordings={[
          { ...tile, ref: { ...tile.ref, beats: [{ atSec: 4, label: 'Scrolls back' }] } },
        ]}
      />,
    )
    const video = container.querySelector('video')!
    Object.defineProperty(video, 'duration', { configurable: true, value: 40 })
    fireEvent.durationChange(video)
    const slider = container.querySelector('[role="slider"]')!
    expect(slider.getAttribute('aria-valuemax')).toBe('40')
    fireEvent.keyDown(slider, { key: 'ArrowRight' })
    expect(video.currentTime).toBe(1)
    fireEvent.keyDown(slider, { key: 'End' })
    expect(video.currentTime).toBe(40)
  })

  it('names each beat once once the recording’s length is known', () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    const { container } = render(
      <WalkthroughTab
        projectId="project"
        recordings={[
          {
            ...tile,
            ref: {
              ...tile.ref,
              beats: [
                { atSec: 28, label: 'Saves the change' },
                { atSec: 0, label: 'Opens the chats list' },
                { atSec: 12, label: 'Scrolls back' },
              ],
            },
          },
        ]}
      />,
    )
    const video = container.querySelector('video')!
    Object.defineProperty(video, 'duration', { configurable: true, value: 40 })
    fireEvent.durationChange(video)
    expect(
      within(container)
        .getAllByRole('button', { name: /^Play from / })
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      'Play from 00:00: Opens the chats list',
      'Play from 00:12: Scrolls back',
      'Play from 00:28: Saves the change',
    ])
    const mark = container.querySelector<HTMLButtonElement>('button[title="00:12 · Scrolls back"]')!
    expect(mark.getAttribute('aria-hidden')).toBe('true')
    expect(mark.tabIndex).toBe(-1)
    fireEvent.click(mark)
    expect(video.currentTime).toBe(12)
    expect(play).toHaveBeenCalledTimes(1)
  })
})
