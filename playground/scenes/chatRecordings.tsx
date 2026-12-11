import { useState, type ReactNode } from 'react'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import {
  ProjectsContext,
  restoreUnsent,
  takeOutgoing,
  type AppNote,
  type ChatDraft,
  type ChatVideoAttachments,
  type ChatVideoDigest,
} from 'thefactory-ui/headless'
import { ChatInput, MessageRow } from 'thefactory-ui/web'
import type { ChatMessageLike } from '../../src/headless/utils/chatTypes'
// Not on the package's public surface: the chat body draws it over the composer itself.
import Alert from '../../src/web/primitives/Alert'
import type { Scene } from '../showcase/types'
import { CONTEXT, Frame, LANDSCAPE, POSTER, STATES, previewUrl } from './videoAttachments'
import { CHECKOUT_VIDEO_URL, TIMELINES } from './videoTimelineFixtures'
import {
  RECORDING,
  RECORDING_CLIP,
  RECORDING_MOMENTS,
  RECORDING_NOTES,
  RECORDING_NO_PROJECT,
  RECORDING_PROJECTS,
  RECORDING_REFUSAL,
  RECORDING_TEXT,
  RECORDING_WITH_NETWORK,
} from './chatRecordingsFixtures'

const noop = () => {}

const READY: ChatVideoDigest = {
  ...(STATES.ready as ChatVideoDigest),
  durationSec: 45,
  sizeBytes: 3.4 * 1024 * 1024,
  ...LANDSCAPE,
}

const chatWith = (
  composerNotes?: AppNote[],
  onChangeComposerNotes?: (notes: AppNote[]) => void,
  sentNotes?: AppNote[],
): ChatVideoAttachments => ({
  context: CONTEXT,
  fixedDigests: { [RECORDING_CLIP]: READY },
  fixedMedia: { [RECORDING_CLIP]: { video: CHECKOUT_VIDEO_URL, still: POSTER } },
  fixedTimelines: { [RECORDING_CLIP]: TIMELINES.checkout },
  ...(composerNotes ? { composerNotes } : {}),
  ...(onChangeComposerNotes ? { onChangeComposerNotes } : {}),
  ...(sentNotes ? { sentNotes } : {}),
})

function Projects({ children }: { children: ReactNode }) {
  return <ProjectsContext.Provider value={RECORDING_PROJECTS}>{children}</ProjectsContext.Provider>
}

function Composer({
  draft,
  expanded = false,
  notice,
}: {
  draft: ChatDraft
  expanded?: boolean
  notice?: string
}) {
  const [text, setText] = useState(draft.text)
  const [notes, setNotes] = useState<AppNote[]>(draft.appNotes ?? [])
  const [recordings, setRecordings] = useState<ChatRecordingRef[]>(draft.recordings ?? [])
  return (
    <Frame width={720}>
      <Projects>
        {notice ? (
          <div className="px-4 py-2">
            <Alert>{notice}</Alert>
          </div>
        ) : null}
        <ChatInput
          value={text}
          onChange={setText}
          onSend={noop}
          attachments={[]}
          onChangeAttachments={noop}
          appNotes={notes}
          onChangeAppNotes={setNotes}
          recordings={recordings}
          onChangeRecordings={setRecordings}
          recordingsExpanded={expanded}
          getAttachmentPreviewUrl={previewUrl}
          videoAttachments={chatWith(notes, setNotes)}
        />
      </Projects>
    </Frame>
  )
}

const draftOf = (recording: ChatRecordingRef, notes: AppNote[] = RECORDING_NOTES): ChatDraft => ({
  text: RECORDING_TEXT,
  attachments: [],
  appNotes: [...notes, ...RECORDING_MOMENTS],
  recordings: [recording],
  pending: [],
  paused: false,
})

const EMPTY: ChatDraft = { text: '', attachments: [], pending: [], paused: false }

/** The draft a refused send leaves: taken whole to send, then put back as it was. */
const refusedDraft = (): ChatDraft =>
  restoreUnsent(EMPTY, takeOutgoing(draftOf(RECORDING), (text) => text).taken)

function Sent({
  recordings,
  notes = [...RECORDING_NOTES, ...RECORDING_MOMENTS],
}: {
  recordings: ChatRecordingRef[]
  notes?: AppNote[]
}) {
  const msg = {
    id: 'u1',
    role: 'user',
    content: RECORDING_TEXT,
    recordings,
    appNotes: notes,
  } as ChatMessageLike
  return (
    <Frame width={720}>
      <Projects>
        <MessageRow
          msg={msg}
          globalIndex={0}
          totalMessages={1}
          isThinking={false}
          isLast
          prevUserMessagesLen={1}
          enhancedTotalLength={1}
          getAttachmentPreviewUrl={previewUrl}
          videoAttachments={chatWith(undefined, undefined, notes)}
        />
      </Projects>
    </Frame>
  )
}

const noProjectNotes = RECORDING_NOTES.map((note) => ({ ...note, projectId: '' }))

export const CHAT_RECORDING_SCENES: Scene[] = [
  {
    id: 'chat-recordings',
    title: 'Recordings in a chat',
    component: 'ChatInput · ComposerRecordingRows · ComposerEvidenceProject · SentRecordings',
    group: 'Chat',
    description:
      'Report an issue, Review A, after Open in Assistant: the recording waits in the composer as a note-style row (the clip’s picture and length, Recording · Overseer · <screen>, the moments noted counted, what goes in the message and what stays in the recording). The moments marked while recording are moment notes on the clip, among the composer’s notes. The chevron opens a tick per stream; × takes the recording and its moment notes off. A Project control shows the project the evidence is about and stamps it on the recording and the notes. Once sent, the clip card plays in place with Kept in the recording and In the message; its moments are notes under the message, and lines under the timeline’s rows.',
    states: [
      {
        id: 'composer-collapsed',
        title: 'Composer, recording folded',
        description:
          'The row (2 notes), the notes for the agent with the two moments on the clip, Project TheFactory UI and the message, as Open in Assistant left them.',
        render: () => <Composer draft={draftOf(RECORDING)} />,
      },
      {
        id: 'composer-expanded',
        title: 'Composer, recording open',
        description:
          'The chevron open: In the message with a tick per stream (Video ticked) and Inputs are masked and tokens removed.',
        render: () => <Composer draft={draftOf(RECORDING)} expanded />,
      },
      {
        id: 'composer-network-ticked',
        title: 'Composer, network ticked in',
        description:
          'Network ticked before Send: the row’s line says Video and network in the message.',
        render: () => <Composer draft={draftOf(RECORDING_WITH_NETWORK)} expanded />,
      },
      {
        id: 'project-none',
        title: 'Project: none',
        description:
          'The Project control reads None (Overseer itself): the recording and the notes name no project.',
        render: () => <Composer draft={draftOf(RECORDING_NO_PROJECT, noProjectNotes)} />,
      },
      {
        id: 'sent-video-only',
        title: 'Sent, video only',
        description:
          'The clip card plays in place, Recording · Overseer · TheFactory UI · Home and Kept in the recording: console, network, errors, page changes, diagnostics; then the notes, the clip’s moments among them, with where they were made.',
        render: () => <Sent recordings={[RECORDING]} />,
      },
      {
        id: 'sent-network-ticked',
        title: 'Sent, network ticked',
        description:
          'Network went in the message: Kept in the recording: console, errors, page changes, diagnostics · In the message: network.',
        render: () => <Sent recordings={[RECORDING_WITH_NETWORK]} />,
      },
      {
        id: 'sent-no-clip',
        title: 'Sent, no clip',
        description: 'A recording of streams alone: its heading and line, no card to play.',
        render: () => (
          <Sent
            recordings={[{ ...RECORDING, clip: null, streams: ['console', 'network'], ticked: [] }]}
            notes={[]}
          />
        ),
      },
      {
        id: 'refused-send',
        title: 'Send refused, recording kept',
        description:
          'The send came back refused: the reason over the composer, and the recording, its moment notes, the other notes and the message back where they were.',
        render: () => <Composer draft={refusedDraft()} notice={RECORDING_REFUSAL} />,
      },
    ],
  },
]
