import { useEffect, type ReactNode } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ content: vi.fn() }))
const media = vi.hoisted(() => ({ url: undefined as string | undefined }))
vi.mock('../../../../headless/api', () => ({ getReviewEvidenceContent: api.content }))
vi.mock('../../../../headless', async () => {
  const scrubber = await import('../../../../headless/utils/walkthroughScrubber')
  const copy = await import('../../../../headless/utils/walkthroughScrubberConstants')
  return {
    ...(await import('../../../../headless/hooks/useReviewEvidenceImage')),
    useReviewEvidenceMediaUrl: () => ({ url: media.url, loading: false }),
    fileNameSlug: () => 'recording',
    formatBytes: () => '100 B',
    VIDEO_PAIRS_COPY: {},
    ...scrubber,
    ...copy,
  }
})
vi.mock('react-native', () => ({
  View: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Text: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  Pressable: ({
    children,
    onPress,
    accessibilityLabel,
    accessibilityRole,
    accessibilityState,
    accessible,
  }: {
    children?: ReactNode
    onPress?: () => void
    accessibilityLabel?: string
    accessibilityRole?: string
    accessibilityState?: { selected?: boolean }
    accessible?: boolean
  }) =>
    accessible === false ? (
      <div onClick={onPress}>{children}</div>
    ) : (
      <button
        aria-label={accessibilityLabel}
        role={accessibilityRole}
        aria-current={accessibilityState?.selected ? 'true' : undefined}
        onClick={onPress}
      >
        {children}
      </button>
    ),
  PanResponder: { create: () => ({ panHandlers: {} }) },
}))
vi.mock('../../../hooks/useNativeTheme', async () => ({
  useNativeTheme: () => ({ theme: nativeLightTheme, status: {} }),
  // Only the native presentation boundary is replaced; the byte-fetch hook is real.
}))
import { nativeLightTheme } from '../../../../tokens/native'
vi.mock('../../../icons', () => ({ IconDownload: () => null }))
vi.mock('../../../primitives/Button', () => ({
  Button: ({
    children,
    onPress,
    disabled,
    accessibilityLabel,
  }: {
    children: ReactNode
    onPress: () => void
    disabled?: boolean
    accessibilityLabel: string
  }) => (
    <button aria-label={accessibilityLabel} disabled={disabled} onClick={onPress}>
      {children}
    </button>
  ),
}))
import WalkthroughTab from './WalkthroughTab'
import { MediaHostProvider } from './MediaHostContext'
import type { InlineVideo } from './signoffTypes'

const tile = {
  caption: 'Recording',
  ref: {
    id: 'video',
    runId: 'run',
    projectId: 'project',
    kind: 'recording' as const,
    path: 'video.mp4',
    mediaType: 'video/mp4',
    bytes: 100,
    createdAt: 0,
  },
}
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  media.url = undefined
})

function InlineProbe({ video }: { video: InlineVideo }) {
  useEffect(() => {
    video.handleRef.current = {
      enterFullscreen: () => {},
      seek: (atSec) => video.onTimeChange?.(atSec),
    }
    video.onDuration?.(30)
    video.onTimeChange?.(9)
  }, [video])
  return null
}

describe('native recording save', () => {
  it('shows a byte-fetch failure, enables retry and saves the retried bytes', async () => {
    api.content.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ data: 'video' })
    const save = vi.fn()
    render(<WalkthroughTab projectId="project" recordings={[tile]} onSaveFile={save} />)
    expect(api.content).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Save the recording' }))
    await screen.findByText('The recording could not be saved. Try again.')
    const retry = screen.getByRole('button', { name: 'Save the recording' })
    expect(retry.hasAttribute('disabled')).toBe(false)
    expect(save).not.toHaveBeenCalled()
    fireEvent.click(retry)
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith({
        name: 'recording.mp4',
        dataUri: `data:video/mp4;base64,${btoa('video')}`,
      }),
    )
    expect(api.content).toHaveBeenCalledTimes(2)
    expect(screen.queryByText('The recording could not be saved. Try again.')).toBeNull()
  })

  it('shows a recording’s beats in time order when this host cannot play it', () => {
    render(
      <WalkthroughTab
        projectId="project"
        recordings={[
          {
            ...tile,
            ref: {
              ...tile.ref,
              beats: [
                { atSec: 9, label: 'The list is where it was' },
                { atSec: 0, label: 'Opens the chats list' },
                { atSec: 4, label: 'Scrolls back to the earlier place' },
              ],
            },
          },
        ]}
      />,
    )
    const text = document.body.textContent ?? ''
    expect(text.indexOf('Opens the chats list')).toBeLessThan(
      text.indexOf('Scrolls back to the earlier place'),
    )
    expect(text.indexOf('Scrolls back to the earlier place')).toBeLessThan(
      text.indexOf('The list is where it was'),
    )
    expect(text).toContain('00:00')
  })

  it('names each beat once when the recording can be played', async () => {
    media.url = 'https://media.test/video?grant=one'
    render(
      <MediaHostProvider value={{ renderInlineVideo: (video) => <InlineProbe video={video} /> }}>
        <WalkthroughTab
          projectId="project"
          recordings={[
            {
              ...tile,
              ref: {
                ...tile.ref,
                beats: [
                  { atSec: 9, label: 'The list is where it was' },
                  { atSec: 0, label: 'Opens the chats list' },
                  { atSec: 4, label: 'Scrolls back to the earlier place' },
                ],
              },
            },
          ]}
        />
      </MediaHostProvider>,
    )
    await screen.findByText('00:30')
    expect(
      screen
        .getAllByRole('button', { name: /^Play from / })
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      'Play from 00:00: Opens the chats list',
      'Play from 00:04: Scrolls back to the earlier place',
      'Play from 00:09: The list is where it was',
    ])
    const scrolled = 'Play from 00:04: Scrolls back to the earlier place'
    fireEvent.click(screen.getByRole('button', { name: scrolled }))
    expect(screen.getByRole('button', { name: scrolled }).getAttribute('aria-current')).toBe('true')
  })
})
