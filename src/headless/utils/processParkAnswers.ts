import { PROCESS_TURN_LIMIT_RAISE_DETAIL } from 'thefactory-tools/constants'
import { processManagerOfferedAnswers, processManagerStopPick } from 'thefactory-tools/utils'
import type {
  ProcessManagerAnswer,
  ProcessManagerPickedAnswer,
  ProcessParkAction,
  ProcessParkChoice,
} from 'thefactory-tools/types'

import {
  PARK_ANSWER_CONFIRM,
  PARK_ANSWERS_COPY,
  PARK_ANSWER_NOTE_LABEL,
  PARK_ANSWER_NOTE_LABELS,
  PARK_MINOR_CHOICES,
  PARK_OWN_ANSWER_CHOICES,
} from './processParkAnswersConstants'
import type { ParkNoteReach } from './processAnswerNoteTypes'
import type {
  ParkAnswerHolds,
  ParkAnswerKept,
  ParkAnswerOffer,
  ParkAnswerOpenedAt,
  ParkAnswerView,
  ParkAnswersView,
} from './processParkAnswersTypes'
import { processRetryPickStart } from './processTurnLimitView'
import type { ProcessRetryPick } from './processTurnLimitViewTypes'

/** An answer by the choice it is on, whichever stop offers it. */
type OnChoice = { offer: Pick<ParkAnswerOffer, 'choice' | 'recovery'> }

type AnswerOpens = OnChoice & Pick<ParkAnswerView, 'key' | 'note' | 'optionalNote'>

/**
 * A stop's answers for the "Needs you" card, each its own button. The
 * manager's come first, in its order, each with the words it sends and, when
 * it is named otherwise, what the stop itself calls it (`stopLabel`); two that
 * send the same thing are one, the first. An answer with no note stands for
 * its choice; every other choice the stop offers — a way on told apart by its
 * id, and one the manager answered only with a note — follows as plain, carrying on unchecked last of them, so no choice is ever lost, and
 * with no manager answers the card offers the plain choices. One with no note
 * named the same as one that carries a note says so (`withoutNote`). The tags
 * are read off the stop's pick ({@link processManagerStopPick}): the
 * manager's pick on its answer, held included, or in its own words
 * (`managerPick`) when no answer carries it; Overseer's own first answer as a
 * suggestion when the manager picked none. The one that `leads` is the pick,
 * else the suggestion, else the stop's primary choice, else the first — never
 * one an answer `holds` names, which shows held, with its reason. The pick is
 * listed first, held or not, then the one that leads; the endings are quiet
 * links apart (`minor`). `noteReach` says which answers offer a note beside
 * them ({@link processAnswerNoteReach}). Pure.
 */
export function processParkAnswersView(
  choices: readonly ProcessParkChoice[],
  manager?: {
    answers?: readonly ProcessManagerAnswer[]
    recommendedChoice?: ProcessParkAction
    recommendation?: string
  },
  holds: ParkAnswerHolds = {},
  noteReach: (offer: ProcessParkChoice) => ParkNoteReach | undefined = () => undefined,
): ParkAnswersView {
  const written = eachSentOnce(processManagerOfferedAnswers(manager?.answers, choices))
  const stopPick = manager
    ? processManagerStopPick(
        {
          ...manager,
          answers: [...(manager.answers ?? [])],
          recommendation: manager.recommendation ?? '',
        },
        choices,
      )
    : {}
  const managerPick = stopPick.manager
  const pickKey = managerPick && 'choice' in managerPick ? pickedKey(managerPick) : undefined
  const suggestedKey = stopPick.suggested ? pickedKey(stopPick.suggested) : undefined
  const fromManager: ParkAnswerView[] = written.flatMap((answer, i) => {
    const offer = choices.find((c) => choiceKey(c) === writtenKey(answer))
    return offer
      ? [answerView(offer, `${answer.choice}:${i}`, false, noteReach(offer), answer)]
      : []
  })
  const stoodFor = new Set(written.filter((answer) => !answer.note).map(writtenKey))
  const unanswered = choices.filter((c) => !stoodFor.has(choiceKey(c)))
  const plain = [
    ...unanswered.filter((c) => c.choice !== 'continue'),
    ...unanswered.filter((c) => c.choice === 'continue'),
  ].map((c) => answerView(c, choiceKey(c), false, noteReach(c)))
  const named = (a: ParkAnswerView) => JSON.stringify([answerKey(a), a.label])
  const namedWithNote = new Set(fromManager.filter((a) => a.note).map(named))
  const listed = [...fromManager, ...plain].map((a) =>
    !a.note && namedWithNote.has(named(a))
      ? { ...a, withoutNote: PARK_ANSWERS_COPY.withoutNote }
      : a,
  )
  const pickAt = pickKey ? listed.findIndex((a) => answerKey(a) === pickKey) : -1
  const suggestedAt = suggestedKey ? listed.findIndex((a) => answerKey(a) === suggestedKey) : -1
  const all = listed
    .map((a, i) => (i === pickAt ? { ...a, pick: true } : i === suggestedAt ? suggestedOf(a) : a))
    .map((a) => heldOf(a, holds))
  const buttons = all.filter((a) => !parkAnswerIsMinor(a.offer))
  const open = buttons.filter((a) => !a.held)
  const leading =
    open.find((a) => a.pick) ??
    open.find((a) => a.suggested) ??
    open.find((a) => fromManager.length === 0 && a.offer.primary === true) ??
    open[0]
  const first = buttons.filter((a) => a.pick || a === leading)
  return {
    answers: [
      ...first.filter((a) => a.pick),
      ...first.filter((a) => !a.pick),
      ...buttons.filter((a) => !first.includes(a)),
    ].map((a) => (a === leading ? { ...a, leads: true as const } : a)),
    minor: all.filter((a) => parkAnswerIsMinor(a.offer)),
    fromManager: fromManager.length > 0,
    ...(managerPick && 'text' in managerPick && managerPick.text
      ? { managerPick: managerPick.text }
      : {}),
  }
}

function suggestedOf(answer: ParkAnswerView): ParkAnswerView {
  return { ...answer, suggested: true }
}

function pickedKey(picked: ProcessManagerPickedAnswer): string {
  return offerKey(picked.choice, picked.recovery)
}

function answerKey(answer: OnChoice): string {
  return choiceKey(answer.offer)
}

/** Each reason a held quiet link of the card is held for, once, in the card's order; a button shows its own. Pure. */
export function parkAnswersHeldReasons(view: {
  minor: readonly Pick<ParkAnswerView, 'heldReason'>[]
}): string[] {
  return [...new Set(view.minor.flatMap((a) => (a.heldReason ? [a.heldReason] : [])))]
}

function heldOf(answer: ParkAnswerView, holds: ParkAnswerHolds): ParkAnswerView {
  const heldReason = holds[answer.choice]
  return heldReason ? { ...answer, held: true, heldReason } : answer
}

/** Whether an answer is a quiet link rather than a button: the endings. Pure. */
export function parkAnswerIsMinor(offer: Pick<ProcessParkChoice, 'choice'>): boolean {
  return PARK_MINOR_CHOICES.has(offer.choice)
}

/**
 * The choice an answer in the person's own words goes with at a stop: the
 * first the stop offers that takes words — none when none does. Pure.
 */
export function parkOwnAnswerChoice(
  choices: readonly Pick<ProcessParkChoice, 'choice'>[],
): ProcessParkChoice['choice'] | undefined {
  return PARK_OWN_ANSWER_CHOICES.find((c) => choices.some((offer) => offer.choice === c))
}

/** The offered choice an answer is on: its choice, and for a way on which one by its id. */
function offerKey(choice: string, recovery: string | undefined): string {
  return recovery ? `${choice}:${recovery}` : choice
}

function writtenKey(answer: ProcessManagerAnswer): string {
  return offerKey(answer.choice, answer.recovery)
}

/** The manager's answers without any that sends what an earlier one sends, whatever its label. */
function eachSentOnce(answers: readonly ProcessManagerAnswer[]): ProcessManagerAnswer[] {
  const sent = answers.map((a) => JSON.stringify([writtenKey(a), a.note, a.turnLimit]))
  return answers.filter((_, i) => sent.indexOf(sent[i]!) === i)
}

function choiceKey(offer: Pick<ParkAnswerOffer, 'choice' | 'recovery'>): string {
  return offerKey(offer.choice, offer.recovery?.id)
}

function raisedTo(
  offer: ProcessParkChoice,
  written: ProcessManagerAnswer | undefined,
): string | undefined {
  const to = written?.turnLimit
  const from = offer.turnLimit?.current
  if (!to || !from) return undefined
  return PROCESS_TURN_LIMIT_RAISE_DETAIL(from.maxTurns, to)
}

function answerView(
  offer: ProcessParkChoice,
  key: string,
  pick: boolean,
  reach: ParkNoteReach | undefined,
  written?: ProcessManagerAnswer,
): ParkAnswerView {
  const confirm = PARK_ANSWER_CONFIRM[offer.choice]
  return {
    key,
    choice: offer.choice,
    label: written?.label ?? offer.label,
    ...(written?.label && written.label !== offer.label ? { stopLabel: offer.label } : {}),
    does: raisedTo(offer, written) ?? offer.detail,
    pick,
    offer,
    ...(written?.why ? { why: written.why } : {}),
    ...(written?.turnLimit && offer.turnLimit ? { turnLimit: written.turnLimit } : {}),
    ...(written?.note
      ? {
          note: written.note,
          noteLabel: PARK_ANSWER_NOTE_LABELS[offer.choice] ?? PARK_ANSWER_NOTE_LABEL,
        }
      : {}),
    ...(!written?.note && parkAnswerTakesOptionalNote(offer)
      ? { optionalNote: PARK_ANSWER_NOTE_LABEL }
      : {}),
    ...(!written?.note && reach ? { addsNote: reach } : {}),
    ...(confirm ? { confirm } : {}),
  }
}

/** The muted lines under an answer's name: what the stop calls it, and that it goes without the note its twin carries. Pure. */
export function parkAnswerSubs(
  answer: Pick<ParkAnswerView, 'stopLabel' | 'withoutNote'>,
): string[] {
  return [answer.stopLabel, answer.withoutNote].filter((sub) => sub !== undefined)
}

/**
 * Whether an answer can go with a note the person may add: a way on that
 * tries the step again another way, whose agent the note reaches — never one
 * that decides an earlier gate, whose text is the message itself. Pure.
 */
export function parkAnswerTakesOptionalNote(
  offer: Pick<ProcessParkChoice, 'choice' | 'recovery'>,
): boolean {
  return offer.choice === 'recover' && !!offer.recovery && !offer.recovery.decidesGate
}

/**
 * The retry pick an answer starts from before the person changes anything:
 * the stop's own start, on the limit a manager's raise names when the answer
 * is one. Pure.
 */
export function parkAnswerRetryPickStart(
  retryChoice: ProcessParkChoice,
  answer: Pick<ParkAnswerView, 'turnLimit'> | undefined,
): ProcessRetryPick {
  const start = processRetryPickStart(retryChoice)
  return answer?.turnLimit ? { ...start, turnLimit: answer.turnLimit } : start
}

/**
 * How an answer opens again once the question after it was cancelled: on the
 * words it carries where they went as they are, else on the person's own.
 * Nothing where it had none to give, or is no longer offered. Pure.
 */
export function parkAnswerReopened(
  view: { answers: readonly AnswerOpens[] },
  kept: ParkAnswerKept | undefined,
): ParkAnswerOpenedAt | undefined {
  const answer = view.answers.find((one) => one.key === kept?.key)
  if (!kept || !answer) return undefined
  const draft = kept.note ?? ''
  const on = answerKey(answer)
  if (answer.note === undefined)
    return draft ? { key: answer.key, as: 'add', draft, on } : undefined
  return { key: answer.key, as: draft === answer.note ? 'words' : 'edit', draft, on }
}

/**
 * Where an open answer is now that the stop's answers may have been laid out
 * anew: the row it was opened on, else the first on the same choice — with the
 * person's words, edited where that row carries words of its own. Pure.
 */
export function parkAnswerOpenedOn(
  view: { answers: readonly AnswerOpens[] },
  opened: ParkAnswerOpenedAt | undefined,
): ParkAnswerOpenedAt | undefined {
  if (!opened) return undefined
  const there = view.answers.find((one) => one.key === opened.key)
  if (there && (opened.on === undefined || answerKey(there) === opened.on)) return opened
  const moved = view.answers.find((one) => answerKey(one) === opened.on)
  if (!moved || opened.as === 'words') return undefined
  if (moved.note !== undefined) return { ...opened, key: moved.key, as: 'edit' }
  return moved.optionalNote ? { ...opened, key: moved.key, as: 'add' } : undefined
}

/** The offered choice an answer is on, the same whoever worded it. Pure. */
export function parkAnswerChoiceKey(answer: OnChoice): string {
  return answerKey(answer)
}
