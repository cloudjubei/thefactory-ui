import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import {
  videoAttachmentView,
  videoTimelineMarksOf,
  videoTimelineRowAt,
  videoTimelineView,
  type ChatVideoDigest,
  type ChatVideoTimeline,
} from 'thefactory-ui/headless'
import SentVideoAttachment from '../../src/native/compound/chat/SentVideoAttachment'
import VideoTimelineScreen from '../../src/native/compound/chat/VideoTimelineScreen'
import { MediaHostProvider } from '../../src/native/compound/chat/signoff/MediaHostContext'
import type { InlineVideo, MediaHost } from '../../src/native/compound/chat/signoff/signoffTypes'
import { OnFixtures } from '../scenes/onFixtures'
import { busyTimeout } from '../scenes/pageBusy'
import {
  TIMELINE_VIDEO,
  TIMELINE_VIDEO_NAME,
  videoUrlOf,
  TIMELINES,
  TIMELINE_NOTES,
} from '../scenes/videoTimelineFixtures'
import type { NativeView } from './views'

const noop = () => {}
const FAR_OFF = '2999-01-01T00:00:00.000Z'
const POSTER =
  TIMELINES.checkout.entries[0]?.kind === 'still' ? TIMELINES.checkout.entries[0].url : ''

const DIGEST: ChatVideoDigest = {
  stage: 'ready',
  tokens: { overviewTokens: 2400, closerLookTokens: 600 },
  transcript: 'done',
  poster: 'stills/t-00m00.0s.jpg',
  durationSec: 16,
  sizeBytes: 9.8 * 1024 * 1024,
  width: 720,
  height: 405,
}

const TIMELINE_STATES: Record<string, ChatVideoTimeline> = {
  checkout: TIMELINES.checkout,
  'every-screen': TIMELINES.everyScreen,
  long: TIMELINES.long,
  'close-ups': TIMELINES.closeUps,
  'sounds-and-actions': TIMELINES.soundsAndActions,
  preparing: TIMELINES.preparing,
  failed: TIMELINES.failed,
  empty: TIMELINES.empty,
  'not-started': TIMELINES.notStarted,
}

/** The browser's own player standing in for the app's: it seeks, pauses and tells its time. */
function BrowserInlineVideo({ video }: { video: InlineVideo }) {
  const ref = useRef<HTMLVideoElement>(null)
  const { handleRef, startAtSec, onMetadata, onPlayingChange, onTimeChange, onFailed } = video
  useEffect(() => {
    handleRef.current = {
      enterFullscreen: () => void ref.current?.requestFullscreen().catch(noop),
      seek: (atSec) => {
        if (!ref.current) return
        ref.current.currentTime = atSec
        void ref.current.play().catch(noop)
      },
      pause: () => ref.current?.pause(),
      time: () => ref.current?.currentTime ?? 0,
    }
    return () => {
      handleRef.current = null
    }
  }, [handleRef])
  return (
    <video
      ref={ref}
      src={video.uri}
      autoPlay
      muted
      playsInline
      controls
      style={{ width: '100%', height: '100%', backgroundColor: '#000000' }}
      onLoadedMetadata={({ currentTarget }) => {
        onMetadata({ width: currentTarget.videoWidth, height: currentTarget.videoHeight })
        if (startAtSec) currentTarget.currentTime = startAtSec
      }}
      onPlay={() => onPlayingChange(true)}
      onPause={() => onPlayingChange(false)}
      onTimeUpdate={({ currentTarget }) => onTimeChange?.(currentTarget.currentTime)}
      onError={({ currentTarget }) => onFailed('load', currentTarget.currentTime)}
    />
  )
}

const PLAYER: MediaHost = {
  renderInlineVideo: (video) => <BrowserInlineVideo video={video} />,
}

const sourceOf = (url: string) => ({ video: async () => ({ url, expiresAt: FAR_OFF }) })

/** Presses play as a person would: a first tap shows the controls, the second plays. */
function Pressed({ children }: { children: ReactNode }) {
  useEffect(() => {
    const press = () =>
      document.querySelector<HTMLElement>(`[aria-label="Play ${TIMELINE_VIDEO_NAME}"]`)?.click()
    press()
    return busyTimeout(press, 0)
  }, [])
  return <>{children}</>
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <OnFixtures>
      <MediaHostProvider value={PLAYER}>
        <ScrollView>
          <View style={{ padding: 16, width: 390, maxWidth: '100%', gap: 12 }}>{children}</View>
        </ScrollView>
      </MediaHostProvider>
    </OnFixtures>
  )
}

function TimelineCard({ timeline }: { timeline: ChatVideoTimeline }) {
  const [open, setOpen] = useState(false)
  return (
    <SentVideoAttachment
      name={TIMELINE_VIDEO_NAME}
      view={videoAttachmentView({
        ...DIGEST,
        durationSec: timeline.durationSec ?? DIGEST.durationSec,
      })}
      poster={{ uri: POSTER }}
      source={sourceOf(videoUrlOf(timeline))}
      timeline={videoTimelineView(timeline)}
      timelineOpen={open}
      onTimelineOpenChange={setOpen}
    />
  )
}

/**
 * The timeline's screen, the chat's notes on the video's moments under the rows they fall in. A
 * time played stands out as the playhead's row.
 */
function NotedTimeline({
  timeline = TIMELINES.checkout,
  noted = false,
  closeUpIndex,
}: {
  timeline?: ChatVideoTimeline
  noted?: boolean
  closeUpIndex?: number
}) {
  const [played, setPlayed] = useState<number>()
  const view = videoTimelineView(
    timeline,
    noted
      ? videoTimelineMarksOf(TIMELINE_VIDEO, TIMELINE_NOTES.sent, TIMELINE_NOTES.composer)
      : undefined,
  )
  return (
    <VideoTimelineScreen
      isOpen
      name={TIMELINE_VIDEO_NAME}
      view={view}
      playheadIndex={
        played !== undefined && view.state === 'rows' ? videoTimelineRowAt(view.rows, played) : -1
      }
      onBack={noop}
      onPlayFrom={setPlayed}
      {...(closeUpIndex !== undefined ? { initialCloseUpIndex: closeUpIndex } : {})}
    />
  )
}

const timelineOf = (state: string | null) =>
  TIMELINE_STATES[state ?? 'checkout'] ?? TIMELINES.checkout

/** The video timeline and noted moments on native, on fixed data: no network, no clock. */
export const VIDEO_TIMELINE_VIEWS: readonly NativeView[] = [
  {
    id: 'video-timeline-card',
    title: 'Video card with Timeline',
    render: (address) => {
      const card = <TimelineCard timeline={TIMELINES.checkout} />
      return <Frame>{address.get('state') === 'playing' ? <Pressed>{card}</Pressed> : card}</Frame>
    },
  },
  {
    id: 'video-timeline-screen',
    title: 'Video timeline screen',
    render: (address) => {
      const view = videoTimelineView(timelineOf(address.get('state')))
      const playhead = view.state === 'rows' ? videoTimelineRowAt(view.rows, 13) : -1
      return (
        <VideoTimelineScreen
          isOpen
          name={TIMELINE_VIDEO_NAME}
          view={view}
          playheadIndex={playhead}
          onBack={noop}
          onPlayFrom={noop}
        />
      )
    },
  },
  {
    id: 'video-timeline-marks',
    title: 'Noted moments in the timeline',
    render: () => (
      <OnFixtures>
        <NotedTimeline noted />
      </OnFixtures>
    ),
  },
  {
    id: 'video-close-up',
    title: 'Close-up screen',
    render: (address) => (
      <OnFixtures>
        <NotedTimeline
          timeline={TIMELINES.closeUps}
          closeUpIndex={address.get('state') === 'middle' ? 1 : 0}
        />
      </OnFixtures>
    ),
  },
]
