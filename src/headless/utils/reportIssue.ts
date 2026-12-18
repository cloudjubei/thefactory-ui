import type {
  ChatRecordingRef,
  RecordingConsoleEntry,
  RecordingNetworkEntry,
  RecordingStreamName,
} from 'thefactory-tools/types'
import { APP_NOTE_TEXT } from './appNotesConstants'
import type { AppNote } from './appNotesTypes'
import type { AssistantSeed } from './assistantTypes'
import type { RecorderResult } from './recorderTypes'
import type { ScreenshotImageSize, ScreenshotPixelRect } from './screenshotAnnotationTypes'
import {
  REPORT_ISSUE_CAP_SLACK_MS,
  REPORT_ISSUE_IDLE,
  REPORT_ISSUE_STREAMS,
  REPORT_ISSUE_TEXT,
  REPORT_ISSUE_WARN_LEFT_MS,
  REPORT_ISSUE_MOMENT_STEPS_PER_SEC,
} from './reportIssueConstants'
import type {
  RecordingPillView,
  ReportIssueEvent,
  ReportIssueMark,
  ReportIssueMarkRow,
  ReportIssueSeedInput,
  ReportIssueState,
  ReportIssueStreamRow,
  ReportIssueWhere,
  ScreenAccessStatus,
  SelectorElement,
} from './reportIssueTypes'
import { attachmentDisplayName, chatAppNoteOfAttachment } from 'thefactory-tools/utils'
import { nextAppNoteId } from './appNotes'

function withMark(
  marks: readonly ReportIssueMark[],
  index: number,
  change: (mark: ReportIssueMark) => ReportIssueMark | null,
): ReportIssueMark[] {
  return marks.flatMap((mark, at) => {
    if (at !== index) return [mark]
    const next = change(mark)
    return next ? [next] : []
  })
}

function openEvent(state: ReportIssueState, event: ReportIssueEvent): ReportIssueState {
  switch (event.type) {
    case 'notes':
      return { ...state, notes: event.notes }
    case 'markNote':
      return {
        ...state,
        marks: withMark(state.marks, event.index, (m) => ({ ...m, note: event.note })),
      }
    case 'markRemove':
      return { ...state, marks: withMark(state.marks, event.index, () => null) }
    case 'tick':
      if (event.stream === 'video') return state
      return {
        ...state,
        ticked: state.ticked.includes(event.stream)
          ? state.ticked.filter((stream) => stream !== event.stream)
          : [...state.ticked, event.stream],
      }
    case 'project':
      return { ...state, projectId: event.projectId }
    case 'text':
      return { ...state, text: event.text }
    default:
      return state
  }
}

/**
 * One step of a report: the shortcut opens report mode on a new Assistant chat, the bar points
 * and records, the clip's stop opens the review, and Open in Assistant ends the report once the
 * chat opened. A failed record or open keeps everything and says why. Pure.
 */
export function reportIssueReducer(
  state: ReportIssueState,
  event: ReportIssueEvent,
): ReportIssueState {
  if (event.type === 'open') {
    if (state.phase !== 'idle') return state
    return {
      ...REPORT_ISSUE_IDLE,
      phase: 'pointing',
      context: event.context,
      projectId: event.projectId,
    }
  }
  if (state.phase === 'idle') return state
  switch (event.type) {
    case 'close':
    case 'opened':
      return REPORT_ISSUE_IDLE
    case 'recording':
      if (state.phase !== 'pointing' && state.phase !== 'review') return state
      return {
        ...state,
        phase: 'recording',
        recording: null,
        marks: [],
        capped: false,
        error: null,
      }
    case 'recordFailed':
      return { ...state, error: event.error }
    case 'mark':
      if (state.phase !== 'recording') return state
      return { ...state, marks: [...state.marks, { atMs: event.atMs, note: '' }] }
    case 'stopped':
      if (state.phase !== 'recording') return state
      return { ...state, phase: 'review', recording: event.recording, capped: event.capped }
    case 'openAssistant':
      if (state.phase !== 'pointing' && state.phase !== 'review') return state
      return { ...state, phase: 'opening', error: null }
    case 'openFailed':
      if (state.phase !== 'opening') return state
      return {
        ...state,
        phase: state.recording ? 'review' : 'pointing',
        error: event.error,
      }
    default:
      return openEvent(state, event)
  }
}

/** A time as the pill and the review read it: `0:45`, `5:00`. Pure. */
export function reportClock(ms: number): string {
  const whole = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(whole / 60)
  const seconds = whole % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

/**
 * The pill's reading: the time run, the longest clip or what is left of it once `warnLeftMs` or
 * less is left. Pure.
 */
export function recordingPillOf(
  elapsedMs: number,
  maxMs: number,
  warnLeftMs: number = REPORT_ISSUE_WARN_LEFT_MS,
): RecordingPillView {
  const left = Math.max(0, maxMs - elapsedMs)
  const warn = left <= warnLeftMs
  return {
    elapsed: reportClock(elapsedMs),
    cap: warn
      ? REPORT_ISSUE_TEXT.left(reportClock(left))
      : REPORT_ISSUE_TEXT.of(reportClock(maxMs)),
    warn,
    progress: maxMs > 0 ? Math.min(1, Math.max(0, elapsedMs / maxMs)) : 1,
  }
}

/** What shows under the pill once a moment is marked. Pure. */
export function markedToast(atMs: number): string {
  return REPORT_ISSUE_TEXT.marked(reportClock(atMs))
}

/** Where report mode was opened: `Overseer · TheFactory UI · Home`. Pure. */
export function reportIssueWhere(where: ReportIssueWhere): string {
  return [REPORT_ISSUE_TEXT.overseer, where.projectTitle?.trim(), where.screen.trim()]
    .filter((part): part is string => !!part)
    .join(' · ')
}

/** The bar's Open in Assistant, with the notes it hands over. Pure. */
export function reportIssueOpenLabel(noteCount: number): string {
  return noteCount > 0
    ? REPORT_ISSUE_TEXT.openWithNotes(APP_NOTE_TEXT.count(noteCount))
    : REPORT_ISSUE_TEXT.openInAssistant
}

const count = (value: number) => value.toLocaleString('en-US')

const isHttp = (entry: RecordingNetworkEntry) => entry.kind === 'http'
const failedHttp = (entry: RecordingNetworkEntry) =>
  !!entry.failure || (typeof entry.status === 'number' && entry.status >= 400)

function withCount(first: string, second: string | null): string {
  return second ? `${first}, ${second}` : first
}

function streamDetail(
  stream: RecordingStreamName,
  recording: RecorderResult,
  markCount: number,
): string {
  switch (stream) {
    case 'video':
      return `${reportClock(recording.durationMs)} · ${REPORT_ISSUE_TEXT.marks(markCount)}`
    case 'console': {
      const lines = (recording.streams.console ?? []) as RecordingConsoleEntry[]
      const errors = lines.filter((line) => line.level === 'error').length
      return withCount(
        REPORT_ISSUE_TEXT.lines(count(lines.length)),
        errors ? REPORT_ISSUE_TEXT.errorsOf(count(errors)) : null,
      )
    }
    case 'network': {
      const requests = ((recording.streams.network ?? []) as RecordingNetworkEntry[]).filter(isHttp)
      const failed = requests.filter(failedHttp).length
      return withCount(
        REPORT_ISSUE_TEXT.requests(count(requests.length)),
        failed ? REPORT_ISSUE_TEXT.failed(count(failed)) : null,
      )
    }
    case 'errors':
    case 'pages':
      return count(recording.streams[stream]?.length ?? 0)
    case 'dom':
      return REPORT_ISSUE_TEXT.events(count(recording.streams.dom?.length ?? 0))
    case 'diagnostics':
      return REPORT_ISSUE_TEXT.diagnostics
  }
}

/** Each stream the recording holds, in the review's order, with what it holds and its tick. Pure. */
export function reportIssueStreamRows(
  recording: RecorderResult | null,
  ticked: readonly RecordingStreamName[],
  markCount: number,
): ReportIssueStreamRow[] {
  if (!recording) return []
  return REPORT_ISSUE_STREAMS.filter(({ stream }) =>
    stream === 'video' ? !!recording.clip : !!recording.streams[stream],
  ).map(({ stream, name }) => {
    const fixed = stream === 'video'
    const on = fixed || ticked.includes(stream)
    return {
      stream,
      name,
      detail: streamDetail(stream, recording, markCount),
      ticked: on,
      fixed,
      state: on ? REPORT_ISSUE_TEXT.inTheMessage : REPORT_ISSUE_TEXT.keptInRecording,
    }
  })
}

/** The marked moments as rows, each placed on the clip's scrubber. Pure. */
export function reportIssueMarkRows(
  marks: readonly ReportIssueMark[],
  durationMs: number,
): ReportIssueMarkRow[] {
  return marks.map((mark, index) => ({
    index,
    time: reportClock(mark.atMs),
    note: mark.note,
    at: durationMs > 0 ? Math.min(1, Math.max(0, mark.atMs / durationMs)) : 0,
  }))
}

/** Whether a clip that stopped on its own ran to the longest a recording runs. Pure. */
export function stoppedAtCap(durationMs: number, maxMs: number): boolean {
  return durationMs >= maxMs - REPORT_ISSUE_CAP_SLACK_MS
}

/**
 * An element of Overseer as a note points at it: its path from the root, each step by its place
 * among the elements of its kind, as the app bridge names a pick. Pure.
 */
export function overseerElementSelector(element: SelectorElement): string {
  const parts: string[] = []
  for (let node: SelectorElement | null = element; node; node = node.parentElement) {
    let index = 1
    for (
      let sibling = node.previousElementSibling;
      sibling;
      sibling = sibling.previousElementSibling
    )
      if (sibling.localName === node.localName) index += 1
    parts.unshift(`${node.localName}:nth-of-type(${index})`)
  }
  return parts.join(' > ')
}

/** Notes made on Overseer itself about the project picked; empty for none. Pure. */
export function withOverseerProject(notes: readonly AppNote[], projectId: string): AppNote[] {
  return notes.map((note) => (note.source?.kind === 'overseer' ? { ...note, projectId } : note))
}

/** A recording of Overseer about the project picked, or about none. Pure. */
export function recordingRefWithProject(
  ref: ChatRecordingRef,
  projectId: string,
): ChatRecordingRef {
  const source = ref.source
  if (source?.kind !== 'overseer') return ref
  const { projectId: _previous, ...rest } = source
  return { ...ref, source: projectId ? { ...rest, projectId } : rest }
}

/** The recorder's marked moments as moment notes on the kept clip, after the notes already held. */
function withMarkedMoments(
  notes: readonly AppNote[],
  marks: readonly ReportIssueMark[],
  clip: string,
  projectId: string,
): AppNote[] {
  const made = [...notes]
  for (const mark of marks) {
    made.push(
      chatAppNoteOfAttachment({
        id: nextAppNoteId(made.map((note) => note.id)),
        projectId,
        comment: mark.note,
        target: {
          kind: 'moment',
          timeSec:
            Math.round((mark.atMs / 1000) * REPORT_ISSUE_MOMENT_STEPS_PER_SEC) /
            REPORT_ISSUE_MOMENT_STEPS_PER_SEC,
        },
        source: {
          kind: 'attachment',
          file: clip,
          media: 'video',
          title: attachmentDisplayName(clip),
        },
      }),
    )
  }
  return made
}

/**
 * What the new Assistant chat's composer opens with: the message, the notes, the recording, and
 * its marked moments as moment notes on the clip, all about the project picked. Pure.
 */
export function reportIssueSeed(input: ReportIssueSeedInput): AssistantSeed {
  const text = input.text.trim()
  const ref = input.ref ? recordingRefWithProject(input.ref, input.projectId) : null
  const clip = ref?.clip ?? null
  const picked = withOverseerProject(input.notes, input.projectId)
  const notes = clip ? withMarkedMoments(picked, input.marks, clip, input.projectId) : picked
  return {
    ...(text ? { text } : {}),
    ...(notes.length ? { notes } : {}),
    ...(ref ? { recordings: [ref] } : {}),
  }
}

/**
 * Whether a refused Record was the desktop's Screen Recording setting, so the fix-it opens it.
 * Read only after a refusal: macOS says denied before it ever asked. Pure.
 */
export function screenAccessBlocked(status: ScreenAccessStatus): boolean {
  return status === 'denied'
}

/**
 * Where a region of the window (in its points, e.g. Overseer under the report's bar) sits in a
 * picture of the window, in the picture's pixels, kept to what lies inside it; null when there is
 * nothing to cut: the whole picture, nothing, or a window of no size. Pure.
 */
export function regionInPicture(
  region: ScreenshotPixelRect,
  viewport: ScreenshotImageSize,
  image: ScreenshotImageSize,
): ScreenshotPixelRect | null {
  if (viewport.width <= 0 || viewport.height <= 0) return null
  const left = Math.max(0, region.x)
  const top = Math.max(0, region.y)
  const right = Math.min(viewport.width, region.x + region.width)
  const bottom = Math.min(viewport.height, region.y + region.height)
  if (right <= left || bottom <= top) return null
  if (left === 0 && top === 0 && right === viewport.width && bottom === viewport.height) return null
  const scaleX = image.width / viewport.width
  const scaleY = image.height / viewport.height
  return {
    x: left * scaleX,
    y: top * scaleY,
    width: (right - left) * scaleX,
    height: (bottom - top) * scaleY,
  }
}
