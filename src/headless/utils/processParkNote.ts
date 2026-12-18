import type {
  ProcessParkAction,
  ProcessParkChoice,
  ProcessWaitingKind,
  ProofKind,
  ProofKindUnavailable,
} from 'thefactory-tools/types'
import { PROCESS_NOTE_MAX_CHARS } from 'thefactory-tools/constants'
import { canonicalProofKinds } from 'thefactory-tools/utils'

import {
  ACCEPT_DROPPED_NOTE_COPY,
  ANSWER_FILES_CHOICES,
  DECLINE_NOTE_COPY,
  DEFER_NOTE_COPY,
  ANSWER_FILES_MAX,
  PARK_NOTE_CHOICES,
  PARK_NOTE_COUNTER_FROM,
  PARK_NOTE_COPY,
  PARK_NOTE_REQUIRED_CHOICES,
  PARK_NOTE_TOO_LONG,
  REQUEST_PROOF_CHOICES,
  RETRY_NOTE_COPY,
  RETRY_OPTIONAL_NOTE_COPY,
  SEND_TO_DEVELOPER_NOTE_COPY,
  SEND_TO_DEVELOPER_UNCHECKED_NOTE_COPY,
  WAITING_NOTE_COPY,
} from './processParkNoteConstants'
import { LIVE_CHECK_SEND_NOTE_COPY } from './liveCheckWatchConstants'
import type { ParkNoteCopy, ParkNoteLimit, RequestProofChoice } from './processParkNoteTypes'

/** The text a way on drafts for the earlier gate it decides — a message to send — for the person to edit before it goes. Pure. */
export function parkRecoveryDraft(offer: Pick<ProcessParkChoice, 'recovery'>): string | undefined {
  return offer.recovery?.decidesGate?.text
}

/**
 * What a choice says it does for the note as it stands: its words for a note
 * once one is typed, where a note changes what it does — a "Try again" whose
 * note goes to the step instead of running the checks. Pure.
 */
export function parkDetailForNote(
  detail: string,
  offer: Pick<ProcessParkChoice, 'detailWithNote'>,
  note: string | undefined,
): string {
  return note?.trim() && offer.detailWithNote ? offer.detailWithNote : detail
}

/** Whether choosing this at a park opens a note composer rather than acting at once. */
export function choiceTakesNote(choice: ProcessParkAction): boolean {
  return PARK_NOTE_CHOICES.has(choice)
}

/**
 * Whether sending an answer opens the note composer first: a choice that takes
 * a note, or one its stop offers with an optional note, sent without one —
 * unless it is a ready answer, whose brief is written already, so it goes at
 * once. Pure.
 */
export function parkAnswerOpensNote(
  offer: Pick<ProcessParkChoice, 'choice' | 'partialProof' | 'preExistingBreak' | 'noteOptional'>,
  note: string | undefined,
): boolean {
  if (note || offer.partialProof || offer.preExistingBreak) return false
  return offer.noteOptional === true || choiceTakesNote(offer.choice)
}

/**
 * The composer's words for a park choice that takes a note: sending work to the developer — from a
 * proving step that could not check when the stop's `offer` needs the note, else from the checks —
 * accepting a dropped change, trying again — the note optional when the stop's `offer` says so —
 * declining a permission, deferring a blocked feature, else a request for changes.
 */
export function parkNoteCopy(
  choice: ProcessParkAction,
  offer?: Pick<ProcessParkChoice, 'noteRequired' | 'noteOptional'>,
  /** The stop is a "Watch it live": the note says what the person saw. */
  watched?: boolean,
): ParkNoteCopy {
  if (choice === 'send-to-developer') {
    if (watched) return LIVE_CHECK_SEND_NOTE_COPY
    return offer?.noteRequired ? SEND_TO_DEVELOPER_UNCHECKED_NOTE_COPY : SEND_TO_DEVELOPER_NOTE_COPY
  }
  if (choice === 'accept-dropped-change') return ACCEPT_DROPPED_NOTE_COPY
  if (choice === 'retry') return offer?.noteOptional ? RETRY_OPTIONAL_NOTE_COPY : RETRY_NOTE_COPY
  if (choice === 'decline') return DECLINE_NOTE_COPY
  if (choice === 'defer') return DEFER_NOTE_COPY
  return PARK_NOTE_COPY
}

/** Whether the note IS the answer — by its choice, or as the stop's `offer` says — so the composer will not send it blank. */
export function parkNoteRequired(
  choice: ProcessParkAction,
  offer?: Pick<ProcessParkChoice, 'noteRequired'>,
): boolean {
  return PARK_NOTE_REQUIRED_CHOICES.has(choice) || offer?.noteRequired === true
}

/**
 * The composer's words for answering a waiting agent: why, under the choice's
 * own name, when it is declined or its feature deferred; else an answer to a
 * question, else more info. Pure.
 */
export function waitingNoteCopy(
  kind: ProcessWaitingKind,
  choice?: ProcessParkAction,
): ParkNoteCopy {
  if (choice === 'decline') return DECLINE_NOTE_COPY
  if (choice === 'defer') return DEFER_NOTE_COPY
  return WAITING_NOTE_COPY[kind]
}

/**
 * How a draft stands against the shared note cap, counting what it sends (its
 * edges trimmed): a counter once it nears the cap, and over it — Send held
 * back, with why — once past. Pure.
 */
export function parkNoteLimit(draft: string): ParkNoteLimit {
  const length = draft.trim().length
  if (length < PARK_NOTE_COUNTER_FROM) return { over: false }
  const counter = `${length} / ${PROCESS_NOTE_MAX_CHARS}`
  return length > PROCESS_NOTE_MAX_CHARS
    ? { counter, over: true, tooLong: PARK_NOTE_TOO_LONG }
    : { counter, over: false }
}

/** The proof a request requires once one kind is switched on or off, canonical. Pure. */
export function toggleRequestedProof(
  kinds: readonly ProofKind[],
  kind: ProofKind,
  on: boolean,
): ProofKind[] {
  return canonicalProofKinds(on ? [...kinds, kind] : kinds.filter((k) => k !== kind))
}

/**
 * The proof a request for changes can require, as its switches offer it: each
 * kind the run cannot produce here (`unavailable`, the run's `proofUnavailable`)
 * held off with why, so it is never chosen only to fail later. Pure.
 */
export function requestProofChoices(
  unavailable: readonly ProofKindUnavailable[] = [],
): RequestProofChoice[] {
  return REQUEST_PROOF_CHOICES.map((choice) => {
    const reason = unavailable.find((u) => u.kind === choice.kind)?.reason
    return reason ? { ...choice, unavailable: reason } : { ...choice }
  })
}

/** The note a draft sends: trimmed, never cut short, and none at all when blank. */
export function parkNoteToSend(draft: string): string | undefined {
  const note = draft.trim()
  return note === '' ? undefined : note
}

/** Whether answering with this choice can hand the waiting agent files. */
export function answerTakesFiles(choice: ProcessParkAction): boolean {
  return ANSWER_FILES_CHOICES.has(choice)
}

/** The files an answer hands over after adding `picked`: each once, in order, at most {@link ANSWER_FILES_MAX}. */
export function addAnswerFiles(current: readonly string[], picked: readonly string[]): string[] {
  return [...new Set([...current, ...picked])].slice(0, ANSWER_FILES_MAX)
}
