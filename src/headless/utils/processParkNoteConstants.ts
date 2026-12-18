import { PROCESS_NOTE_MAX_CHARS_TEXT } from 'thefactory-tools/constants'
import type { ProcessParkAction, ProcessWaitingKind, ProofKind } from 'thefactory-tools/types'

import type { ParkNoteCopy, RequestProofChoice } from './processParkNoteTypes'

/** The length from which a note field shows how much of the shared note cap is used. */
export const PARK_NOTE_COUNTER_FROM = 1800

/** What a note field says when its note is past the cap, so Send is held back. */
export const PARK_NOTE_TOO_LONG = `Too long to send — keep it to ${PROCESS_NOTE_MAX_CHARS_TEXT}.`

/** The park choices that ask for a note before they are sent. */
export const PARK_NOTE_CHOICES: ReadonlySet<ProcessParkAction> = new Set([
  'request-changes',
  'more-info',
  'send-to-developer',
  'accept-dropped-change',
  'decline',
  'defer',
])

/** The park choices whose note is the whole answer, so they cannot be sent empty. */
export const PARK_NOTE_REQUIRED_CHOICES: ReadonlySet<ProcessParkAction> = new Set([
  'more-info',
  'accept-dropped-change',
  'decline',
  'defer',
])

/** The composer's words at a gate: a request for changes always sends the work back to be fixed. */
export const PARK_NOTE_COPY: ParkNoteCopy = {
  prompt:
    'What should change? Optional — the code review’s findings are sent to the fix either way, and the work comes back here.',
  submitLabel: 'Send back to be fixed',
}

/** The composer's words when a feature's checks send its work back to the developer. */
export const SEND_TO_DEVELOPER_NOTE_COPY: ParkNoteCopy = {
  prompt: 'What should the developer do? Optional — the checks’ findings go with it.',
  submitLabel: 'Send back',
}

/** The composer's words when a proving step that could not check sends the work to the developer: the note is required. */
export const SEND_TO_DEVELOPER_UNCHECKED_NOTE_COPY: ParkNoteCopy = {
  prompt: 'What should the developer change? Why it could not check goes with it.',
  submitLabel: 'Send to the developer',
}

/** The composer's words when a person tries a step again with a note of their own. */
export const RETRY_NOTE_COPY: ParkNoteCopy = {
  prompt: 'What should the agent do differently this time?',
  submitLabel: 'Try again',
}

/** The composer's words when a person tries again a step that stopped its attempt: the note is optional, as why it stopped goes to the step anyway. */
export const RETRY_OPTIONAL_NOTE_COPY: ParkNoteCopy = {
  prompt:
    'What should the agent do differently this time? Optional — why the step stopped goes to it either way.',
  submitLabel: 'Try again',
}

/** The composer's words for a way on that sends a drafted message: the person edits it, then sends it. */
export const PARK_RECOVERY_DRAFT_COPY: ParkNoteCopy = {
  prompt: 'The message, as it will be sent',
  submitLabel: 'Send',
}

/** The composer's words when a person accepts that an earlier merge dropped a change on purpose. */
export const ACCEPT_DROPPED_NOTE_COPY: ParkNoteCopy = {
  prompt: 'Why was dropping it right?',
  submitLabel: 'Accept',
}

/** The composer's words when a person declines what an agent asked permission for. */
export const DECLINE_NOTE_COPY: ParkNoteCopy = {
  prompt: 'Why decline? The agent carries on without it.',
  submitLabel: 'Decline',
}

/** The composer's words when a person leaves a blocked feature open for later. */
export const DEFER_NOTE_COPY: ParkNoteCopy = {
  prompt: 'Why leave it for later? The feature stays open.',
  submitLabel: 'Defer',
}

export const PARK_NOTE_CANCEL = 'Cancel'

/** The proof kind of a page to try. */
export const TRY_IT_PROOF_KIND: ProofKind = 'try-it'

/** What a request for changes can require of its fix, in the order the composer offers it. */
export const REQUEST_PROOF_CHOICES: readonly RequestProofChoice[] = [
  { kind: 'ui-before-after', label: 'Require on-screen proof (before/after screens)' },
  { kind: 'ui-video', label: 'Require a before/after video' },
  { kind: TRY_IT_PROOF_KIND, label: 'Require a page to try at sign-off' },
  { kind: 'unit-tests', label: 'Require tests that cover the change' },
  { kind: 'live-backend', label: 'Require a check against the live backend' },
]

/** The heading over the proof a request for changes requires. */
export const REQUEST_PROOF_HEADING = 'The fix must show'

/** The composer's words when a waiting agent is answered or told more, by what it asked. */
export const WAITING_NOTE_COPY: Record<ProcessWaitingKind, ParkNoteCopy> = {
  question: { prompt: 'Your answer', submitLabel: 'Send answer' },
  permission: { prompt: 'What should the agent know?', submitLabel: 'Send and continue' },
  blocker: { prompt: 'What should the agent know?', submitLabel: 'Send and continue' },
}

/** The park choices whose answer can hand the waiting agent files. */
export const ANSWER_FILES_CHOICES: ReadonlySet<ProcessParkAction> = new Set(['more-info'])

/** The most files one answer hands over — the backend refuses more. */
export const ANSWER_FILES_MAX = 10

/** The words around the files an answer hands over. */
export const ANSWER_FILES_COPY = {
  attach: 'Attach file',
  fromProject: 'From project',
  pickerTitle: 'Files from the project',
  remove: (name: string) => `Remove ${name}`,
  uploading: (name: string) => `Uploading ${name}…`,
  full: `Up to ${ANSWER_FILES_MAX} files`,
  uploadFailed: (name: string) => `${name} could not be uploaded.`,
} as const
