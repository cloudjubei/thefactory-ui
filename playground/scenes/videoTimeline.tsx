import { useState } from 'react'
import {
  videoAttachmentView,
  videoTimelineMarksOf,
  videoTimelineView,
  type AppNote,
  type ChatVideoAttachments,
  type ChatVideoDigest,
  type ChatVideoTimeline,
} from 'thefactory-ui/headless'
import { MessageRow } from 'thefactory-ui/web'
import type { ChatMessageLike } from '../../src/headless/utils/chatTypes'
// Not on the package's public surface: the card and the screen draw these themselves.
import SentVideoAttachment from '../../src/web/compound/chat/SentVideoAttachment'
import VideoTimelineScreen from '../../src/web/compound/chat/VideoTimelineScreen'
import type { Scene, SceneState } from '../showcase/types'
import {
  CONTEXT,
  Frame,
  LANDSCAPE,
  POSTER,
  Pressed,
  STATES,
  previewUrl,
  sourceOf,
} from './videoAttachments'
import {
  CHECKOUT_VIDEO_URL,
  TIMELINES,
  TIMELINE_NOTES,
  TIMELINE_VIDEO,
  TIMELINE_VIDEO_NAME,
  videoUrlOf,
} from './videoTimelineFixtures'

const noop = () => {}
const READY = {
  ...(STATES.ready as ChatVideoDigest),
  durationSec: 16,
  sizeBytes: 9.8 * 1024 * 1024,
}
const READY_LANDSCAPE = { ...READY, ...LANDSCAPE }

function TimelineCard({
  timeline,
  open = true,
  playheadSec,
}: {
  timeline: ChatVideoTimeline | undefined
  open?: boolean
  playheadSec?: number
}) {
  const [timelineOpen, setTimelineOpen] = useState(open)
  return (
    <SentVideoAttachment
      name={TIMELINE_VIDEO_NAME}
      view={videoAttachmentView({
        ...READY,
        durationSec: timeline?.durationSec ?? READY.durationSec,
      })}
      posterUrl={POSTER}
      source={sourceOf(videoUrlOf(timeline))}
      timeline={videoTimelineView(timeline)}
      timelineOpen={timelineOpen}
      onTimelineOpenChange={setTimelineOpen}
      {...(playheadSec !== undefined ? { fixedPlayheadSec: playheadSec } : {})}
    />
  )
}

function Playing({ showControls = false }: { showControls?: boolean }) {
  const [timelineOpen, setTimelineOpen] = useState(true)
  return (
    <Frame width={560}>
      <Pressed>
        <SentVideoAttachment
          name={TIMELINE_VIDEO_NAME}
          view={videoAttachmentView(READY_LANDSCAPE)}
          posterUrl={POSTER}
          source={sourceOf(CHECKOUT_VIDEO_URL)}
          showControls={showControls}
          timeline={videoTimelineView(TIMELINES.checkout)}
          timelineOpen={timelineOpen}
          onTimelineOpenChange={setTimelineOpen}
          fixedPlayheadSec={13}
        />
      </Pressed>
    </Frame>
  )
}

/** A sent card with its timeline open, the chat's notes on its moments under the rows they fall in. */
function NotedTimeline({
  timeline = TIMELINES.checkout,
  sent = [],
  waiting = [],
  closeUpIndex,
}: {
  timeline?: ChatVideoTimeline
  sent?: AppNote[]
  waiting?: AppNote[]
  closeUpIndex?: number
}) {
  const [timelineOpen, setTimelineOpen] = useState(true)
  return (
    <Frame width={560}>
      <SentVideoAttachment
        name={TIMELINE_VIDEO_NAME}
        view={videoAttachmentView(READY)}
        posterUrl={POSTER}
        source={sourceOf(videoUrlOf(timeline))}
        timeline={videoTimelineView(timeline, videoTimelineMarksOf(TIMELINE_VIDEO, sent, waiting))}
        timelineOpen={timelineOpen}
        onTimelineOpenChange={setTimelineOpen}
        {...(closeUpIndex !== undefined ? { initialCloseUpIndex: closeUpIndex } : {})}
      />
    </Frame>
  )
}

const CHAT: ChatVideoAttachments = {
  context: CONTEXT,
  fixedDigests: { [TIMELINE_VIDEO]: READY_LANDSCAPE },
  fixedMedia: { [TIMELINE_VIDEO]: { video: CHECKOUT_VIDEO_URL, still: POSTER } },
  fixedTimelines: { [TIMELINE_VIDEO]: TIMELINES.checkout },
}

function Sent() {
  const msg = {
    id: 'u1',
    role: 'user',
    content: 'Here is where it breaks',
    files: [TIMELINE_VIDEO],
  } as ChatMessageLike
  return (
    <Frame width={560}>
      <MessageRow
        msg={msg}
        globalIndex={0}
        totalMessages={1}
        isThinking={false}
        isLast
        prevUserMessagesLen={1}
        enhancedTotalLength={1}
        getAttachmentPreviewUrl={previewUrl}
        videoAttachments={CHAT}
      />
    </Frame>
  )
}

const timelineState = (
  id: string,
  title: string,
  description: string,
  timeline: ChatVideoTimeline | undefined,
  playheadSec?: number,
): SceneState => ({
  id,
  title,
  description,
  render: () => (
    <Frame width={460}>
      <TimelineCard timeline={timeline} {...(playheadSec !== undefined ? { playheadSec } : {})} />
    </Frame>
  ),
})

export const VIDEO_TIMELINE_SCENES: Scene[] = [
  {
    id: 'video-timeline',
    title: 'Video timeline',
    component: 'SentVideoAttachment · VideoTimelineList',
    group: 'Chat',
    description:
      'Decision 1A: the sent card’s Timeline pill opens the digest under the card, 420 wide, in time order: stills with their text and close-ups, actions, what was said and sounds. Each time plays the video from there; the row at the playhead stands out. On a small screen it is a screen of its own.',
    states: [
      {
        id: 'closed',
        title: 'Closed',
        description: 'The pill beside the info button, not pressed.',
        render: () => (
          <Frame width={460}>
            <TimelineCard timeline={TIMELINES.checkout} open={false} />
          </Frame>
        ),
      },
      timelineState(
        'open',
        'Open',
        'The fold under the card: TIMELINE, the count, then the rows.',
        TIMELINES.checkout,
      ),
      timelineState(
        'at-the-playhead',
        'At the playhead',
        'Playing at 00:13: that row stands out in the accent tint.',
        TIMELINES.checkout,
        13.4,
      ),
      {
        id: 'playing',
        title: 'Open while playing',
        description: 'The player above, the fold under it, full screen and close in the corner.',
        render: () => <Playing showControls />,
      },
      timelineState(
        'in-progress',
        'Being read',
        'Still being made: the same one line of stage and percent as the card.',
        TIMELINES.preparing,
      ),
      timelineState('not-read', 'Not read yet', 'No digest begun.', TIMELINES.notStarted),
      timelineState('loading', 'Reading', 'Asked for, not answered yet.', undefined),
      timelineState('failed', 'Failed', 'The digest’s reason, in one line.', TIMELINES.failed),
      timelineState(
        'empty',
        'Nothing on it',
        'A finished digest with no moments.',
        TIMELINES.empty,
      ),
      timelineState(
        'long-list',
        'A long video',
        'Forty moments: the fold scrolls at 300 tall, the card stays put.',
        TIMELINES.long,
      ),
      timelineState(
        'close-ups',
        'Close-ups',
        'A still with close-ups: a line each, its crop, place and text.',
        TIMELINES.closeUps,
      ),
      timelineState(
        'sounds-and-actions',
        'Sounds and actions',
        'Silence and music until when they end, a sudden sound, and every kind of action, one that failed.',
        TIMELINES.soundsAndActions,
      ),
      timelineState(
        'on-every-screen',
        'On every screen',
        'What sits on most stills is said once, over the rows.',
        TIMELINES.everyScreen,
      ),
      {
        id: 'phone-screen',
        title: 'Small screen',
        description:
          'Its own screen over the chat, with Back; a time goes back and plays the card from there.',
        overlay: true,
        render: () => (
          <VideoTimelineScreen
            isOpen
            name={TIMELINE_VIDEO_NAME}
            view={videoTimelineView(TIMELINES.checkout)}
            playheadIndex={7}
            onBack={noop}
            onPlayFrom={noop}
          />
        ),
      },
      {
        id: 'in-a-message',
        title: 'In a message',
        description: 'The real message row: the pill opens and closes the fold.',
        render: () => <Sent />,
      },
      {
        id: 'marks-in-timeline',
        title: 'Noted moments in the timeline',
        description:
          'Each moment the chat’s notes point at on the video is a line under the row it falls in: the flag, its time, the note’s comment or No note, and Sent or In your message. The rows are as they were. Moments are made in the viewer beside the chat (Point at it), not from the timeline.',
        render: () => (
          <NotedTimeline sent={TIMELINE_NOTES.sent} waiting={TIMELINE_NOTES.composer} />
        ),
      },
      {
        id: 'close-up-viewer',
        title: 'Close-up opened',
        description:
          'Decision 6A: a close-up line is a button of its own. It opens the crop at its real size over the chat, with its time, place and text, the arrows through every close-up of the video and Play from its time.',
        render: () => <NotedTimeline timeline={TIMELINES.closeUps} closeUpIndex={0} />,
        overlay: true,
      },
      {
        id: 'close-up-viewer-middle',
        title: 'Close-up, one of several',
        description: 'The second of four: both arrows step, the count says where it is.',
        render: () => <NotedTimeline timeline={TIMELINES.closeUps} closeUpIndex={1} />,
        overlay: true,
      },
    ],
  },
]
