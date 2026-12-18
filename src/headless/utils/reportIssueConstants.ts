import { RECORDING_DEFAULT_TICKED } from 'thefactory-tools/constants'
import type { RecordingStreamName } from 'thefactory-tools/types'
import type { ReportIssueState } from './reportIssueTypes'

/** No report under way. */
export const REPORT_ISSUE_IDLE: ReportIssueState = {
  phase: 'idle',
  context: null,
  notes: [],
  marks: [],
  recording: null,
  capped: false,
  ticked: [...RECORDING_DEFAULT_TICKED],
  projectId: '',
  text: '',
  error: null,
}

/** Under this much of the longest clip left, the pill's cap turns amber and counts down. */
export const REPORT_ISSUE_WARN_LEFT_MS = 30_000

/** A clip that stopped on its own this close to the longest one stopped at the cap. */
export const REPORT_ISSUE_CAP_SLACK_MS = 1_000

/** How long "Marked 0:41 · …" shows under the pill. */
export const REPORT_ISSUE_TOAST_MS = 3_000

/** How often the pill's time moves on. */
export const REPORT_ISSUE_TICK_MS = 250

/** The most characters a picked element's markup keeps, as the app bridge keeps it. */
export const REPORT_ISSUE_OUTER_HTML_MAX = 20_000

/** Marks Overseer's own report-mode chrome, which Pick never picks and a recording names. */
export const REPORT_ISSUE_CHROME_ATTRIBUTE = 'data-report-issue'

/** The order the review lists the streams in, with the names people read. */
export const REPORT_ISSUE_STREAMS: readonly { stream: RecordingStreamName; name: string }[] = [
  { stream: 'video', name: 'Video' },
  { stream: 'pages', name: 'Pages' },
  { stream: 'console', name: 'Console' },
  { stream: 'network', name: 'Network' },
  { stream: 'errors', name: 'Errors' },
  { stream: 'dom', name: 'Page changes' },
  { stream: 'diagnostics', name: 'Diagnostics' },
]

export const REPORT_ISSUE_TEXT = {
  heading: 'Reporting an issue',
  overseer: 'Overseer',
  closeLabel: 'Stop reporting',
  record: 'Record',
  recordLabel: 'Record this screen',
  openInAssistant: 'Open in Assistant',
  openWithNotes: (count: string) => `Open in Assistant · ${count}`,
  of: (cap: string) => `of ${cap}`,
  left: (left: string) => `${left} left`,
  markMoment: 'Mark this moment',
  marked: (time: string) => `Marked ${time} · add a note when you review`,
  stop: 'Stop',
  stopLabel: 'Stop recording',
  recordingLabel: 'Recording',
  sheetTitle: 'Report an issue',
  close: 'Close',
  stoppedAtCap: (cap: string) => `Stopped at ${cap}, the longest a recording runs.`,
  noRecording: 'No recording',
  inTheMessage: 'In the message',
  keptInRecording: 'Kept in the recording',
  keptNote:
    'Everything stays in the recording; the agent reads the rest when it needs it. Inputs are masked and tokens removed.',
  project: 'Project',
  noProject: 'None (Overseer itself)',
  message: 'Message',
  messagePlaceholder: 'What went wrong? (optional)',
  markNotePlaceholder: 'Note for the agent (optional)',
  markNoteFor: (time: string) => `Note for the mark at ${time}`,
  removeMark: (time: string) => `Remove the mark at ${time}`,
  forTheAgent: (count: string) => `${count} for the agent`,
  discard: 'Discard',
  discardAsk: 'Discard the recording?',
  keepIt: 'Keep it',
  recordAgain: 'Record again',
  opening: 'Opening…',
  retry: 'Try again',
  play: 'Play the clip',
  marks: (count: number) => (count === 1 ? '1 mark' : `${count} marks`),
  lines: (count: string) => (count === '1' ? '1 line' : `${count} lines`),
  errorsOf: (count: string) => (count === '1' ? '1 error' : `${count} errors`),
  requests: (count: string) => (count === '1' ? '1 request' : `${count} requests`),
  failed: (count: string) => `${count} failed`,
  events: (count: string) => (count === '1' ? '1 event' : `${count} events`),
  diagnostics: 'frame rate, memory',
  screenOff: 'Overseer may not record the screen.',
  openSettings: 'Open settings',
  screenFailed: 'The screen could not be recorded.',
} as const

/** A marked moment is kept to a tenth of a second: a player's time is finer than a person can point. */
export const REPORT_ISSUE_MOMENT_STEPS_PER_SEC = 10
