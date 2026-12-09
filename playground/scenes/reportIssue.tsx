import { useRef, type ReactNode } from 'react'
import {
  AppPageNotes,
  NoteForAgentPopover,
  RecordingPill,
  ReportIssueBar,
  ReportIssueReviewSheet,
} from 'thefactory-ui/web'
import {
  APP_POINTING_DEFAULT_OPTIONS,
  recordingPillOf,
  reportIssueMarkRows,
  reportIssueStreamRows,
  type AppNote,
  type AppPageMark,
  type AppPointing,
  type RecorderResult,
  type ReportIssueMark,
} from 'thefactory-ui/headless'
import type { RecordingStreamName } from 'thefactory-tools/types'
import type { Scene } from '../showcase/types'
import {
  REPORT_CAPPED_RECORDING,
  REPORT_MARKS,
  REPORT_MARKS_ON_PAGE,
  REPORT_NOTES,
  REPORT_PROJECTS,
  REPORT_RECORDING,
  REPORT_SOURCE,
  REPORT_WHERE,
} from './reportIssueFixtures'

const noop = () => {}
const MAX_CLIP_MS = 300_000

const STEPS = [
  { id: 'start', label: 'Bar docked' },
  { id: 'pick', label: 'Note for the agent' },
  { id: 'notes', label: 'Notes with badges' },
  { id: 'denied', label: 'Screen access off' },
  { id: 'recording', label: 'Recording' },
  { id: 'marked', label: 'Moment marked' },
  { id: 'cap', label: '0:20 left' },
  { id: 'review', label: 'Review' },
  { id: 'ticked', label: 'Streams ticked' },
  { id: 'capped', label: 'Stopped at 5:00' },
  { id: 'error', label: 'Upload failed' },
  { id: 'again-denied', label: 'Record again refused' },
  { id: 'discard', label: 'Discard asks' },
] as const

type Step = (typeof STEPS)[number]['id']

function pointing(): AppPointing {
  return {
    source: REPORT_SOURCE,
    name: 'Home',
    mode: 'pick',
    onModeChange: noop,
    options: APP_POINTING_DEFAULT_OPTIONS,
    onOptionsChange: noop,
    onClose: noop,
    capture: {
      phase: 'idle',
      error: null,
      picture: null,
      image: null,
      crop: null,
      title: 'Capture 1',
      where: 'Home',
      onCrop: noop,
      onAdd: noop,
      onRetry: noop,
      onCancel: noop,
    },
  }
}

function Card({ title, body, tone }: { title: string; body: string; tone: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-(--border-subtle) bg-(--surface-raised) p-3.5">
      <div className="flex items-center gap-2">
        <strong className="flex-1 text-sm text-(--text-primary)">{title}</strong>
        <span className="rounded-full border border-(--border-default) px-2 text-[11px] text-(--text-secondary)">
          {tone}
        </span>
      </div>
      <span className="text-[13px] text-(--text-secondary)">{body}</span>
    </div>
  )
}

function OverseerHome({ runRef }: { runRef?: { current: HTMLButtonElement | null } }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-(--surface-base)">
      <div className="flex items-center gap-2.5 border-b border-(--border-subtle) bg-(--surface-raised) px-3.5 py-2.5">
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold text-(--text-primary)">Home</div>
          <div className="text-[12px] text-(--text-secondary)">TheFactory UI · 12 stories</div>
        </div>
        <button type="button" className="btn btn-secondary btn-sm">
          New story
        </button>
        <button ref={runRef} type="button" className="btn btn-primary btn-sm">
          Run sign-off
        </button>
      </div>
      <div className="flex flex-col gap-2.5 p-5">
        <span className="text-[13px] font-semibold text-(--text-secondary)">In progress</span>
        <Card
          title="Report an issue"
          body="Record a clip of Overseer with its console, network and errors, then hand it to the Assistant."
          tone="In progress"
        />
        <Card
          title="Speed-ups"
          body="Twenty small performance features, each checked on its own."
          tone="In progress"
        />
        <span className="text-[13px] font-semibold text-(--text-secondary)">Done</span>
        <Card
          title="Point at things from a chat"
          body="Pick, Mark and Capture beside any chat."
          tone="Done"
        />
        <Card title="Deployments" body="Deploy OSC and WarGames from Overseer." tone="Done" />
      </div>
    </div>
  )
}

function Shell({ bar, children }: { bar?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex h-[720px] w-[1180px] overflow-hidden rounded-lg border border-(--border-subtle)">
      <aside className="flex w-[200px] shrink-0 flex-col gap-1 border-r border-(--border-subtle) bg-(--surface-muted) p-3 text-sm text-(--text-primary)">
        <strong className="mb-2">Overseer</strong>
        <span>Assistant</span>
        <span className="mt-3 text-[11px] text-(--text-secondary)">Projects</span>
        {REPORT_PROJECTS.map((project) => (
          <span key={project.id}>{project.title}</span>
        ))}
      </aside>
      <main className="flex min-w-0 flex-1 flex-col">
        {bar}
        <div className="relative flex min-h-0 flex-1 flex-col">{children}</div>
      </main>
    </div>
  )
}

const DIM = <div className="pointer-events-none absolute inset-0 z-40 bg-[rgb(17_24_39/0.18)]" />

function Pointing({
  notes,
  marks,
  denied,
  popover,
}: {
  notes: AppNote[]
  marks: AppPageMark[]
  denied?: boolean
  popover?: boolean
}) {
  const runRef = useRef<HTMLButtonElement | null>(null)
  return (
    <Shell
      bar={
        <ReportIssueBar
          pointing={pointing()}
          where={REPORT_WHERE}
          noteCount={notes.length}
          onRecord={noop}
          onOpen={noop}
          {...(denied ? { onOpenScreenSettings: noop } : {})}
        />
      }
    >
      <OverseerHome runRef={runRef} />
      {DIM}
      <AppPageNotes marks={marks} numbers />
      {popover ? (
        <NoteForAgentPopover
          anchorRef={runRef}
          title="Pick 1"
          where="“Run sign-off” button"
          initialNote="Nothing happens for 5 seconds"
          onCancel={noop}
          onAdd={noop}
        />
      ) : null}
    </Shell>
  )
}

function Recording({ elapsedMs, toast }: { elapsedMs: number; toast?: string }) {
  return (
    <Shell>
      <OverseerHome />
      <AppPageNotes marks={REPORT_MARKS_ON_PAGE} numbers />
      <div className="absolute left-1/2 top-3 z-50 -translate-x-1/2">
        <RecordingPill
          inline
          view={recordingPillOf(elapsedMs, MAX_CLIP_MS)}
          toast={toast ?? null}
          onMark={noop}
          onStop={noop}
        />
      </div>
    </Shell>
  )
}

function Review({
  recording,
  marks,
  ticked,
  capped = false,
  error = null,
  text = '',
  askDiscard = false,
  denied = false,
}: {
  recording: RecorderResult
  marks: ReportIssueMark[]
  ticked: RecordingStreamName[]
  capped?: boolean
  error?: string | null
  text?: string
  askDiscard?: boolean
  denied?: boolean
}) {
  const withClip = { ...recording, clip: { blob: new Blob([]), mimeType: 'video/webm' } }
  return (
    <>
      <Shell>
        <OverseerHome />
      </Shell>
      <ReportIssueReviewSheet
        clipUrl={null}
        durationMs={recording.durationMs}
        capped={capped}
        maxClipMs={MAX_CLIP_MS}
        marks={reportIssueMarkRows(marks, recording.durationMs)}
        onMarkNote={noop}
        onRemoveMark={noop}
        notes={REPORT_NOTES}
        streams={reportIssueStreamRows(withClip, ticked, marks.length)}
        onTick={noop}
        projects={REPORT_PROJECTS}
        projectId="thefactory-ui"
        onProject={noop}
        text={text}
        onText={noop}
        error={error}
        opening={false}
        onDiscard={noop}
        askDiscard={askDiscard}
        onRecordAgain={noop}
        {...(denied ? { onOpenScreenSettings: noop } : {})}
        onOpen={noop}
      />
    </>
  )
}

function reportStep(step: Step): ReactNode {
  switch (step) {
    case 'start':
      return <Pointing notes={[]} marks={[]} />
    case 'pick':
      return <Pointing notes={[]} marks={[]} popover />
    case 'notes':
      return <Pointing notes={REPORT_NOTES} marks={REPORT_MARKS_ON_PAGE} />
    case 'denied':
      return <Pointing notes={[]} marks={[]} denied />
    case 'recording':
      return <Recording elapsedMs={45_000} />
    case 'marked':
      return <Recording elapsedMs={45_000} toast="Marked 0:44 · add a note when you review" />
    case 'cap':
      return <Recording elapsedMs={280_000} />
    case 'review':
      return <Review recording={REPORT_RECORDING} marks={REPORT_MARKS} ticked={['video']} />
    case 'ticked':
      return (
        <Review
          recording={REPORT_RECORDING}
          marks={REPORT_MARKS}
          ticked={['video', 'network']}
          text="Features vanish after sign-off"
        />
      )
    case 'capped':
      return (
        <Review
          recording={REPORT_CAPPED_RECORDING}
          marks={REPORT_MARKS.slice(0, 1)}
          ticked={['video']}
          capped
        />
      )
    case 'error':
      return (
        <Review
          recording={REPORT_RECORDING}
          marks={REPORT_MARKS}
          ticked={['video']}
          text="Features vanish after sign-off"
          error="The recording could not be kept in the chat."
        />
      )
    case 'again-denied':
      return (
        <Review
          recording={REPORT_RECORDING}
          marks={REPORT_MARKS}
          ticked={['video']}
          error="Permission denied"
          denied
        />
      )
    case 'discard':
      return (
        <Review recording={REPORT_RECORDING} marks={REPORT_MARKS} ticked={['video']} askDiscard />
      )
  }
}

const OVERLAY: readonly Step[] = ['review', 'ticked', 'capped', 'error', 'again-denied', 'discard']

const DESCRIPTIONS: Record<Step, string> = {
  start:
    'The shortcut dims Overseer a little and docks the pointing bar at the top, pushing the page down: Reporting an issue, where you are, Options, a red Close, Pick / Mark / Capture over Overseer itself, a red-outlined Record and Open in Assistant.',
  pick: 'Pick on Overseer: the element outlined and “Note for the agent” with Add to message.',
  notes: 'Two notes on Overseer, numbered where they sit; Open in Assistant counts them.',
  denied:
    'On the desktop, Record was refused and Screen Recording is off for Overseer: the bar says so, with Open settings. Record stays on to try again. The first Record is never held back: macOS asks for Screen Recording once, on that press.',
  recording:
    'While the clip runs: the dark pill at the top centre, 0:45 of 5:00. Overseer is not dimmed and works as normal; the notes keep their badges. Pick and Mark wait until the clip stops: moments are marked with Mark this moment.',
  marked: 'Mark this moment: the time is kept as a video mark, and the pill says so.',
  cap: 'Under 30 seconds left the cap reads in amber and counts down; at 5:00 it stops and opens the review.',
  review:
    'The review over dimmed Overseer: the clip with its marks and notes, one tick per stream (only Video in the message), the project and a message.',
  ticked: 'Network ticked into the message with Video; a message written.',
  capped: 'The clip stopped on its own at 5:00, and the review says so.',
  error:
    'Keeping the recording failed: the review says why and keeps everything; Try again opens the Assistant again without sending the clip a second time.',
  'again-denied':
    'On the desktop, Record again was refused and Screen Recording is off for Overseer: the review says so, with Open settings, and keeps everything; Record again stays on.',
  discard:
    'Discard, or the sheet’s Close, asks first: the clip, its marks, the notes and the message go only once Discard is pressed again.',
}

/** Report an issue on Overseer itself: every state the person decided (Start A · Bar A · Review A). */
export const REPORT_ISSUE_SCENES: Scene[] = [
  {
    id: 'report-issue',
    title: 'Report an issue',
    component: 'ReportIssueFrame',
    group: 'Chat',
    wide: true,
    kind: 'screen',
    description:
      'Report an issue on Overseer itself, web and desktop (Mod+Alt+Shift+F). Decided 12-09 as Start A (dim + bar on top), Bar A (pill, top centre) and Review A (review sheet): the pointing bar docks over Overseer for Pick / Mark / Capture and Record; the clip runs under a dark pill with Mark this moment; its stop opens the review, whose Open in Assistant keeps the recording in a new Assistant chat and opens it with everything waiting in the composer, sending nothing. Notes alone go straight to the composer.',
    states: STEPS.map((step) => ({
      id: step.id,
      title: step.label,
      description: DESCRIPTIONS[step.id],
      ...(OVERLAY.includes(step.id) ? { overlay: true } : {}),
      render: () => reportStep(step.id),
    })),
    controls: [
      {
        id: 'step',
        label: 'Step',
        kind: 'choice',
        options: STEPS.map((step) => ({ id: step.id, label: step.label })),
        default: 'start',
      },
    ],
    presets: STEPS.map((step) => ({ id: step.id, name: step.label, values: { step: step.id } })),
    play: (values) => reportStep(STEPS.find((step) => step.id === values.step)?.id ?? 'start'),
  },
]
