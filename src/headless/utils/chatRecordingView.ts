import type { ChatRecordingRef, RecordingSource, RecordingStreamName } from 'thefactory-tools/types'
import { appNoteSourceLabel } from 'thefactory-tools/utils'
import { appNoteWhere } from './appNotes'
import type { AppNote } from './appNotesTypes'
import type { ChatMessageRecordingLike } from './chatTypes'
import { CHAT_RECORDING_TEXT } from './chatRecordingViewConstants'
import type { EvidenceProjectOption, RecordingTickRow } from './chatRecordingViewTypes'
import { REPORT_ISSUE_STREAMS } from './reportIssueConstants'
import { recordingRefWithProject, reportClock, withOverseerProject } from './reportIssue'

const nameOf = (stream: RecordingStreamName): string =>
  REPORT_ISSUE_STREAMS.find((entry) => entry.stream === stream)?.name ?? stream

const inOrder = (streams: readonly RecordingStreamName[]): RecordingStreamName[] =>
  REPORT_ISSUE_STREAMS.map((entry) => entry.stream).filter((stream) => streams.includes(stream))

const lower = (stream: RecordingStreamName) => nameOf(stream).toLowerCase()

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const inMessage = (ref: ChatRecordingRef, stream: RecordingStreamName): boolean =>
  (stream === 'video' && !!ref.clip) || ref.ticked.includes(stream)

const isFixed = (ref: ChatRecordingRef, stream: RecordingStreamName): boolean =>
  stream === 'video' && !!ref.clip

function withAnd(names: readonly string[]): string {
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/** A recording's heading: `Recording · Overseer · TheFactory UI · Home`; the project only when given. Pure. */
export function recordingTitle(source: RecordingSource | undefined, projectTitle?: string): string {
  const parts: string[] = [CHAT_RECORDING_TEXT.recording]
  switch (source?.kind) {
    case 'overseer':
      parts.push(
        CHAT_RECORDING_TEXT.overseer,
        projectTitle?.trim() ?? '',
        source.title.trim() || source.path.trim(),
      )
      break
    case 'app':
      parts.push(source.title?.trim() || source.url)
      break
    case 'website':
      parts.push(source.title?.trim() || source.url)
      break
    case 'agent-session':
      parts.push(CHAT_RECORDING_TEXT.agentSession)
      break
    case 'browser':
      parts.push(source.title?.trim() || appNoteSourceLabel({ kind: 'website', url: source.url }))
      break
    default:
      break
  }
  return parts.filter(Boolean).join(CHAT_RECORDING_TEXT.separator)
}

/** A recording's clip length as a clock, `10:00`; `undefined` when the recording did not say. Pure. */
export function recordingLengthOf(ref: ChatRecordingRef): string | undefined {
  return ref.durationSec === undefined ? undefined : reportClock(ref.durationSec * 1000)
}

/**
 * A sent recording's heading, naming the project chosen for a recording of Overseer by its title
 * among `projects`, else by its id. Pure.
 */
export function sentRecordingTitle(
  ref: ChatRecordingRef,
  projects: readonly { id: string; title: string }[] | undefined,
): string {
  const id = ref.source?.kind === 'overseer' ? ref.source.projectId : undefined
  const title = id ? (projects?.find((project) => project.id === id)?.title ?? id) : undefined
  return recordingTitle(ref.source, title)
}

/**
 * What a recording waiting in the composer puts in the message and what it keeps:
 * `Video and network in the message · console, errors kept in the recording`; a clip's video
 * always goes. Pure.
 */
export function recordingDraftLine(ref: ChatRecordingRef): string {
  const held = inOrder(ref.streams)
  const ticked = held.filter((stream) => inMessage(ref, stream)).map(lower)
  const kept = held.filter((stream) => !inMessage(ref, stream)).map(lower)
  if (ticked.length === 0) return CHAT_RECORDING_TEXT.keptInRecording(capitalized(withAnd(kept)))
  const sent = CHAT_RECORDING_TEXT.inTheMessage(capitalized(withAnd(ticked)))
  if (kept.length === 0) return sent
  return `${sent}${CHAT_RECORDING_TEXT.separator}${CHAT_RECORDING_TEXT.keptInRecording(kept.join(', '))}`
}

/**
 * The line under a sent recording: what stayed in the recording, then what went in the message
 * besides the clip its card shows; empty when neither has anything. Pure.
 */
export function recordingSentLine(ref: ChatRecordingRef): string {
  const held = inOrder(ref.streams)
  const kept = held.filter((stream) => !inMessage(ref, stream)).map(lower)
  const sent = held.filter((stream) => stream !== 'video' && inMessage(ref, stream)).map(lower)
  return [
    kept.length ? CHAT_RECORDING_TEXT.sentKept(kept.join(', ')) : '',
    sent.length ? CHAT_RECORDING_TEXT.sentIn(sent.join(', ')) : '',
  ]
    .filter(Boolean)
    .join(CHAT_RECORDING_TEXT.separator)
}

/**
 * The streams a recording holds, in the review's order, each with its tick into the message; a
 * clip's video ticked and fixed, since the clip always goes. Pure.
 */
export function recordingTickRows(ref: ChatRecordingRef): RecordingTickRow[] {
  return inOrder(ref.streams).map((stream) => ({
    stream,
    name: nameOf(stream),
    ticked: inMessage(ref, stream),
    fixed: isFixed(ref, stream),
    label: CHAT_RECORDING_TEXT.tickLabel(nameOf(stream)),
  }))
}

/** The recording with a stream it holds ticked in or out of the message; a clip's video stays in. Pure. */
export function withRecordingTick(
  ref: ChatRecordingRef,
  stream: RecordingStreamName,
): ChatRecordingRef {
  if (!ref.streams.includes(stream) || isFixed(ref, stream)) return ref
  const ticked = ref.ticked.includes(stream)
    ? ref.ticked.filter((one) => one !== stream)
    : inOrder([...ref.ticked, stream])
  return { ...ref, ticked }
}

/** The recordings without the one kept as `bundle`. Pure. */
export function withoutRecording(
  recordings: readonly ChatRecordingRef[],
  bundle: string,
): ChatRecordingRef[] {
  return recordings.filter((ref) => ref.bundle !== bundle)
}

/** The recordings with the one kept as `next.bundle` changed to `next`. Pure. */
export function replaceRecording(
  recordings: readonly ChatRecordingRef[],
  next: ChatRecordingRef,
): ChatRecordingRef[] {
  return recordings.map((ref) => (ref.bundle === next.bundle ? next : ref))
}

/** The notes on a recording's clip (its moments); none for a recording without one. Pure. */
export function recordingAppNotesOf(notes: readonly AppNote[], ref: ChatRecordingRef): AppNote[] {
  return ref.clip
    ? notes.filter((note) => note.source?.kind === 'attachment' && note.source.file === ref.clip)
    : []
}

/** The clips of these recordings, for the files shown beside them. Pure. */
export function recordingClips(recordings: readonly ChatRecordingRef[] | undefined): string[] {
  return (recordings ?? []).flatMap((ref) => (ref.clip ? [ref.clip] : []))
}

/** A message's files without these recordings' clips, which their own cards show. Pure. */
export function filesBesideRecordings(
  paths: readonly string[] | undefined,
  recordings: readonly ChatRecordingRef[] | undefined,
): string[] {
  const clips = new Set(recordingClips(recordings))
  return (paths ?? []).filter((path) => !clips.has(path))
}

/**
 * The project the evidence of Overseer itself is about: the first Overseer recording's, else the
 * first Overseer note's; empty for none, and `undefined` when nothing waiting is of Overseer
 * itself, so there is no project to choose. Pure.
 */
export function evidenceProjectOf(
  notes: readonly AppNote[],
  recordings: readonly ChatRecordingRef[],
): string | undefined {
  const recorded = recordings.find((ref) => ref.source?.kind === 'overseer')?.source
  if (recorded?.kind === 'overseer') return recorded.projectId ?? ''
  return notes.find((note) => note.source?.kind === 'overseer')?.projectId
}

/** The notes and recordings of Overseer itself about this project; empty for none. Pure. */
export function withEvidenceProject(
  notes: readonly AppNote[],
  recordings: readonly ChatRecordingRef[],
  projectId: string,
): { notes: AppNote[]; recordings: ChatRecordingRef[] } {
  return {
    notes: withOverseerProject(notes, projectId),
    recordings: recordings.map((ref) => recordingRefWithProject(ref, projectId)),
  }
}

/**
 * The Project control's choices: none (Overseer itself), then each project, and a chosen one it
 * lacks, by its title among `all` projects (hidden ones too), else by its id. Pure.
 */
export function evidenceProjectOptions(
  projects: readonly EvidenceProjectOption[],
  current: string,
  all: readonly EvidenceProjectOption[] = [],
): EvidenceProjectOption[] {
  const listed = projects.map(({ id, title }) => ({ id, title }))
  const missing = current && !listed.some((project) => project.id === current)
  const title = all.find((project) => project.id === current)?.title ?? current
  return [
    { id: '', title: CHAT_RECORDING_TEXT.noProject },
    ...listed,
    ...(missing ? [{ id: current, title }] : []),
  ]
}

/** Where a sent note of Overseer itself was made, `Pick · Home`; empty for a note on a page. Pure. */
export function sentNoteWhere(note: AppNote): string {
  return note.source?.kind === 'overseer' ? appNoteWhere(note) : ''
}

/** A message's recordings as refs; a clip that is not a path reads as none. Pure. */
export function recordingRefsOf(
  recordings: readonly ChatMessageRecordingLike[] | undefined,
): ChatRecordingRef[] {
  return (recordings ?? []).map((ref) => ({
    ...ref,
    clip: typeof ref.clip === 'string' ? ref.clip : null,
  }))
}
