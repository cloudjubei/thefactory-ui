import type { ChatAppNote, ChatRecordingRef, ProcessRun, ProcessStep } from 'thefactory-tools/types'
import {
  appNoteKindLabel,
  appNoteTargetLabel,
  getChatContext,
  processRunIdOfChatContext,
} from 'thefactory-tools/utils'
import { isColleagueReviewDecisionGrant, isProcessActionsGate } from './colleagueReviewDecision'
import type { ReviewDecisionArgs, ReviewGateAnswer } from './colleagueReviewDecisionTypes'
import { COMPOSER_ANSWER_FILES_LABEL, COMPOSER_ANSWER_NOTES_LABEL } from './composerAnswerConstants'
import { joinTexts, uniqueInOrder } from './chatDraft'
import { mergeDraftRecordings } from './chatDraftRecordings'
import type {
  ComposerDraftPart,
  ComposerHandBack,
  ComposerMessageRoute,
} from './composerAnswerTypes'

type GrantLike = { toolName?: string | undefined; args?: unknown; detail?: unknown }

/** A review run as the composer reads it: whether it waits at its approval. */
export type ComposerReviewRun = Partial<Pick<ProcessRun, 'park' | 'ticketReview'>> & {
  id: string
  plan: { steps: readonly Pick<ProcessStep, 'id' | 'kind' | 'gateKind'>[] }
}

function appNoteLine(note: ChatAppNote, number: number): string {
  const [first, ...more] = note.targets
  const target = first ? ` ${appNoteTargetLabel(first, note.source)}` : ''
  const extra = more.length ? ` + ${more.length} more` : ''
  const comment = note.comment.replace(/\s+/g, ' ').trim()
  return `${number}. ${appNoteKindLabel(note)}${target}${extra}${comment ? `: ${comment}` : ''}`
}

/**
 * The note a card is answered with: what the person typed, the composer's app notes numbered as
 * they saw them, and their files (each note's picture, and each recording's clip and bundle, among
 * them) named after it. Pure.
 */
export function composerAnswerNote(
  text: string,
  files: readonly string[],
  notes: readonly ChatAppNote[] = [],
  recordings: readonly ChatRecordingRef[] = [],
): string {
  const named = [
    ...new Set([
      ...files,
      ...notes.flatMap((note) => note.screenshotFile ?? []),
      ...recordings.flatMap((ref) => (ref.clip ? [ref.clip, ref.bundle] : [ref.bundle])),
    ]),
  ]
  return [
    text.trim(),
    notes.length
      ? [COMPOSER_ANSWER_NOTES_LABEL, ...notes.map((note, i) => appNoteLine(note, i + 1))].join(
          '\n',
        )
      : '',
    named.length ? `${COMPOSER_ANSWER_FILES_LABEL} ${named.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')
}

/**
 * The run whose own chat a chat is: the one a message typed there can answer.
 * A ticket's review chat is no run's — a review run works in its own chat —
 * so nothing typed there answers a run. Pure.
 */
export function composerRunIdOfChat(chatId: string | undefined): string | undefined {
  const context = chatId ? getChatContext(chatId) : undefined
  return context ? processRunIdOfChatContext(context) : undefined
}

/**
 * What a message the person sends from a chat's composer becomes. While the
 * chat's review decision card waits — on its row or set aside for later — it
 * is the card's answer, a note on the same call, as a typed answer is an
 * open question's; else, in a colleague review run's own chat (`run`, by
 * {@link composerRunIdOfChat}) while the run waits at its approval, it
 * answers that approval; else it is sent as ever. Never a second turn beside
 * the one the card holds. Pure.
 */
export function composerMessageRoute<G extends GrantLike>(
  grants: readonly G[] | undefined,
  run?: ComposerReviewRun,
): ComposerMessageRoute<G> {
  const card = (grants ?? []).find((g) => isColleagueReviewDecisionGrant(g))
  if (card) return { kind: 'decision-note', grant: card }
  if (run?.ticketReview && isProcessActionsGate(run))
    return { kind: 'run-gate-note', runId: run.id }
  return { kind: 'send' }
}

/**
 * Whether the composer empties itself once a message is taken. A waiting card or
 * run approval answered from the composer never reaches the host's own send, so
 * the composer consumes what it submitted itself; an ordinary send keeps the
 * host's choice (`hostClears`, clearing by default). Pure.
 */
export function composerClearsOnSend(
  route: ComposerMessageRoute<unknown>,
  hostClears: boolean | undefined,
): boolean {
  return route.kind !== 'send' || hostClears !== false
}

/**
 * What the composer holds once a card or run approval refuses the message it was answered with, or
 * `null` when it holds it still. A message with app notes is kept in the composer until the answer
 * is taken; one without empties it at once, so its text, files and recordings come back here as a
 * failed send's do: each ahead of what was typed, added or kept since. Pure.
 */
export function composerAnswerHandBack(
  sent: ComposerDraftPart & { appNotes?: readonly unknown[] | undefined },
  current: ComposerDraftPart,
): ComposerHandBack | null {
  if (sent.appNotes?.length) return null
  const recordings = mergeDraftRecordings(sent.recordings, current.recordings)
  return {
    text: joinTexts(sent.text, current.text),
    attachments: uniqueInOrder([...sent.attachments, ...current.attachments]),
    ...(recordings.length ? { recordings } : {}),
  }
}

/** What answering the decision card with the person's typed note carries. Pure. */
export function reviewDecisionNoteMetadata(note: string): { args: ReviewDecisionArgs } {
  return { args: { choice: 'note', note } }
}

/** How a review run's approval is answered with the person's typed note: sent back with it. Pure. */
export function reviewGateNoteAnswer(note: string): ReviewGateAnswer {
  return { choice: 'request-changes', note }
}

/** Answer the waiting decision card with the person's typed note; `false` when it would not take it. */
export async function answerDecisionCardWithNote(
  grant: { decide: (decision: 'once', metadata: { args: ReviewDecisionArgs }) => Promise<unknown> },
  note: string,
): Promise<boolean> {
  try {
    await grant.decide('once', reviewDecisionNoteMetadata(note))
    return true
  } catch {
    return false
  }
}
