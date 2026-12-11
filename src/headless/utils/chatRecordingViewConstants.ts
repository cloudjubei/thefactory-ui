import { REPORT_ISSUE_TEXT } from './reportIssueConstants'

/** The words a recording in the composer and on a sent message reads with. */
export const CHAT_RECORDING_TEXT = {
  recording: 'Recording',
  overseer: REPORT_ISSUE_TEXT.overseer,
  agentSession: 'Agent session',
  separator: ' · ',
  inTheMessage: (names: string) => `${names} in the message`,
  keptInRecording: (names: string) => `${names} kept in the recording`,
  sentKept: (names: string) => `Kept in the recording: ${names}`,
  sentIn: (names: string) => `In the message: ${names}`,
  tickLabel: (name: string) => `${name} in the message`,
  notes: (count: number) => (count === 1 ? '1 note' : `${count} notes`),
  remove: 'Remove the recording',
  expand: 'Show what goes in the message',
  collapse: 'Hide what goes in the message',
  inMessageHeading: 'In the message',
  keptNote: 'Inputs are masked and tokens removed.',
  project: REPORT_ISSUE_TEXT.project,
  noProject: REPORT_ISSUE_TEXT.noProject,
  projectLabel: 'Project the notes and recordings are about',
  recordingsOnMessage: 'Recordings on this message',
} as const

/** The value a picker that cannot hold an empty one gives "None (Overseer itself)". */
export const CHAT_RECORDING_NO_PROJECT_VALUE = '__none__'
