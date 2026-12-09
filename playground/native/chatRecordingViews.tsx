import { useMemo, useState, type ReactNode } from 'react'
import { ScrollView, View } from 'react-native'
import type { ChatRecordingRef, VideoMarkedMoment } from 'thefactory-tools/types'
import {
  ProjectsContext,
  addVideoMark,
  removeVideoMark,
  restoreUnsent,
  setVideoMarkNote,
  takeOutgoing,
  type AppNote,
  type ChatDraft,
  type ChatVideoAttachments,
  type ChatVideoDigest,
  type ChatVideoMarkDraft,
  type ChatVideoMarks,
} from 'thefactory-ui/headless'
import ChatInput from '../../src/native/compound/chat/ChatInput'
import MessageRow from '../../src/native/compound/chat/MessageRow'
import Alert from '../../src/native/primitives/Alert'
import type { ChatContext } from '../../src/headless/api'
import type { ChatMessageLike } from '../../src/headless/utils/chatTypes'
import { OnFixtures } from '../scenes/onFixtures'
import { CHECKOUT_VIDEO_URL, TIMELINES } from '../scenes/videoTimelineFixtures'
import {
  RECORDING,
  RECORDING_CLIP,
  RECORDING_MARKS,
  RECORDING_NOTES,
  RECORDING_NO_PROJECT,
  RECORDING_PROJECTS,
  RECORDING_REFUSAL,
  RECORDING_SENT_MARKS,
  RECORDING_TEXT,
  RECORDING_WITH_NETWORK,
} from '../scenes/chatRecordingsFixtures'
import type { NativeView } from './views'

const noop = () => {}
const CONTEXT = { type: 'PROJECT', projectId: 'overseer' } as ChatContext
const POSTER =
  TIMELINES.checkout.entries[0]?.kind === 'still' ? TIMELINES.checkout.entries[0].url : ''

const DIGEST: ChatVideoDigest = {
  stage: 'ready',
  tokens: { overviewTokens: 2400, closerLookTokens: 600 },
  transcript: 'done',
  poster: 'stills/t-00m00.0s.jpg',
  durationSec: 45,
  sizeBytes: 3.4 * 1024 * 1024,
  width: 720,
  height: 405,
}

function useMarks(initial: ChatVideoMarkDraft[]): ChatVideoMarks {
  const [items, setItems] = useState(initial)
  return useMemo(
    () => ({
      items,
      add: (mark) => setItems((now) => addVideoMark(now, mark)),
      setNote: (key, note) => setItems((now) => setVideoMarkNote(now, key, note)),
      remove: (key) => setItems((now) => removeVideoMark(now, key)),
    }),
    [items],
  )
}

const chatWith = (marks?: ChatVideoMarks): ChatVideoAttachments => ({
  context: CONTEXT,
  fixedDigests: { [RECORDING_CLIP]: DIGEST },
  fixedMedia: { [RECORDING_CLIP]: { video: CHECKOUT_VIDEO_URL, still: POSTER } },
  fixedTimelines: { [RECORDING_CLIP]: TIMELINES.checkout },
  ...(marks ? { marks } : {}),
})

function Frame({ children }: { children: ReactNode }) {
  return (
    <OnFixtures>
      <ProjectsContext.Provider value={RECORDING_PROJECTS}>
        <ScrollView>
          <View style={{ padding: 16, width: 390, maxWidth: '100%', gap: 12 }}>{children}</View>
        </ScrollView>
      </ProjectsContext.Provider>
    </OnFixtures>
  )
}

const draftOf = (recording: ChatRecordingRef, notes: AppNote[] = RECORDING_NOTES): ChatDraft => ({
  text: RECORDING_TEXT,
  attachments: [],
  videoMarks: RECORDING_MARKS,
  appNotes: notes,
  recordings: [recording],
  pending: [],
  paused: false,
})

const EMPTY: ChatDraft = { text: '', attachments: [], pending: [], paused: false }
const noProjectNotes = RECORDING_NOTES.map((note) => ({ ...note, projectId: '' }))

const COMPOSER_DRAFTS: Record<string, () => ChatDraft> = {
  collapsed: () => draftOf(RECORDING),
  expanded: () => draftOf(RECORDING),
  network: () => draftOf(RECORDING_WITH_NETWORK),
  none: () => draftOf(RECORDING_NO_PROJECT, noProjectNotes),
  refused: () => restoreUnsent(EMPTY, takeOutgoing(draftOf(RECORDING), (text) => text).taken),
}

function Composer({ state }: { state: string }) {
  const draft = (COMPOSER_DRAFTS[state] ?? COMPOSER_DRAFTS.collapsed!)()
  const [text, setText] = useState(draft.text)
  const [notes, setNotes] = useState<AppNote[]>(draft.appNotes ?? [])
  const [recordings, setRecordings] = useState<ChatRecordingRef[]>(draft.recordings ?? [])
  const marks = useMarks(draft.videoMarks ?? [])
  return (
    <>
      {state === 'refused' ? <Alert>{RECORDING_REFUSAL}</Alert> : null}
      <ChatInput
        value={text}
        onChange={setText}
        onSend={noop}
        appNotes={notes}
        onChangeAppNotes={setNotes}
        recordings={recordings}
        onChangeRecordings={setRecordings}
        recordingsExpanded={state === 'expanded' || state === 'network'}
        videoAttachments={chatWith(marks)}
      />
    </>
  )
}

const SENT_RECORDINGS: Record<string, ChatRecordingRef[]> = {
  'video-only': [RECORDING],
  network: [RECORDING_WITH_NETWORK],
  'no-clip': [{ ...RECORDING, clip: null, streams: ['console', 'network'], ticked: [] }],
}

function Sent({ state }: { state: string }) {
  const marks = useMarks([])
  const recordings = SENT_RECORDINGS[state] ?? [RECORDING]
  const clipless = state === 'no-clip'
  const videoMarks: VideoMarkedMoment[] = clipless ? [] : RECORDING_SENT_MARKS
  const msg: ChatMessageLike = {
    id: 'u1',
    role: 'user',
    content: RECORDING_TEXT,
    recordings,
    videoMarks,
    appNotes: clipless ? [] : RECORDING_NOTES,
  }
  return (
    <MessageRow
      msg={msg}
      globalIndex={0}
      totalMessages={1}
      isThinking={false}
      isLast
      prevUserMessagesLen={1}
      enhancedTotalLength={1}
      videoAttachments={chatWith(marks)}
    />
  )
}

/**
 * Recordings in a chat on native, on fixed data: the composer's recording row, folded and open,
 * its Project control, a refused send handing it back, and a sent message playing it (mobile
 * plays the recordings the other clients send).
 */
export const CHAT_RECORDING_VIEWS: readonly NativeView[] = [
  {
    id: 'chat-recordings-composer',
    title: 'Recording in the composer (state: collapsed, expanded, network, none, refused)',
    render: (address) => {
      const state = address.get('state') ?? 'collapsed'
      return (
        <Frame>
          <Composer key={state} state={state} />
        </Frame>
      )
    },
  },
  {
    id: 'chat-recordings-sent',
    title: 'Sent recording (state: video-only, network, no-clip)',
    render: (address) => {
      const state = address.get('state') ?? 'video-only'
      return (
        <Frame>
          <Sent key={state} state={state} />
        </Frame>
      )
    },
  },
]
