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
  PARK_ANSWER_NOTE_LABEL,
  PARK_ANSWER_NOTE_LABELS,
  PARK_MINOR_CHOICES,
  PARK_OWN_ANSWER_CHOICES,
} from './processParkAnswersConstants'
import type { ParkAnswerHolds, ParkAnswerView, ParkAnswersView } from './processParkAnswersTypes'
import { processRetryPickStart } from './processTurnLimitView'
import type { ProcessRetryPick } from './processTurnLimitViewTypes'

/**
 * A stop's answers for the "Needs you" card. The manager's answers come first,
 * in its order, each with the words it sends; every choice the stop offers that
 * the manager did not answer with — a way on told apart by its id — follows as
 * plain, carrying on unchecked last of them, so no choice is ever lost — and
 * the plain accept stays beside a manager's accept in its own words,
 * and with no manager answers the card offers the plain choices. The tags
 * are read off the stop's pick ({@link processManagerStopPick}): the
 * manager's pick on its answer wherever it sits, held included, or in its own
 * words (`managerPick`) when no answer carries it; Overseer's own first answer
 * as a suggestion when the manager picked none. The one in front is the one
 * the person picked (`selectedKey`), else the manager's pick, else the
 * suggestion, else the stop's primary choice, else the first. The endings are
 * links unless picked. An answer `holds` names is held, with its reason, and
 * never goes in front: the next one does. Pure.
 */
export function processParkAnswersView(
  choices: readonly ProcessParkChoice[],
  manager?: {
    answers?: readonly ProcessManagerAnswer[]
    recommendedChoice?: ProcessParkAction
    recommendation?: string
    hostAnswers?: true
  },
  selectedKey?: string,
  holds: ParkAnswerHolds = {},
): ParkAnswersView {
  const written = processManagerOfferedAnswers(manager?.answers, choices)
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
    return offer ? [answerView(offer, `${answer.choice}:${i}`, false, answer)] : []
  })
  const answered = new Set(written.map(writtenKey))
  const reworded = written.some(
    (a) => a.choice === 'continue' && a.label !== undefined && a.label !== acceptOf(choices)?.label,
  )
  const unanswered = choices.filter(
    (c) => !answered.has(choiceKey(c)) || (c.choice === 'continue' && reworded),
  )
  const plain = [
    ...unanswered.filter((c) => c.choice !== 'continue'),
    ...unanswered.filter((c) => c.choice === 'continue'),
  ].map((c) => answerView(c, choiceKey(c), false))
  const listed = [...fromManager, ...plain]
  const pickAt = pickKey ? listed.findIndex((a) => answerKey(a) === pickKey) : -1
  const suggestedAt = suggestedKey ? listed.findIndex((a) => answerKey(a) === suggestedKey) : -1
  const all = listed
    .map((a, i) => (i === pickAt ? { ...a, pick: true } : i === suggestedAt ? suggestedOf(a) : a))
    .map((a) => heldOf(a, holds))
  const open = all.filter((a) => !a.held)
  const lead =
    open.find((a) => a.key === selectedKey) ??
    open.find((a) => a.pick) ??
    open.find((a) => a.suggested) ??
    open.find((a) => fromManager.length === 0 && a.offer.primary === true) ??
    open.find((a) => !parkAnswerIsMinor(a.offer)) ??
    open[0]
  const rest = all.filter((a) => a !== lead)
  return {
    lead,
    others: rest.filter((a) => !parkAnswerIsMinor(a.offer)),
    minor: rest.filter((a) => parkAnswerIsMinor(a.offer)),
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

function answerKey(answer: ParkAnswerView): string {
  return choiceKey(answer.offer)
}

/** Each reason a held answer of the card is held for, once, in the card's order. Pure. */
export function parkAnswersHeldReasons(view: ParkAnswersView): string[] {
  const answers = [view.lead, ...view.others, ...view.minor]
  return [...new Set(answers.flatMap((a) => (a?.heldReason ? [a.heldReason] : [])))]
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
 * The choice an answer in the person's own words goes with at a stop: the one
 * they picked (`picked`), when the stop offers it and it is no ending; else the
 * first the stop offers that takes words — none when none does. Pure.
 */
export function parkOwnAnswerChoice(
  choices: readonly Pick<ProcessParkChoice, 'choice'>[],
  picked?: ProcessParkChoice['choice'],
): ProcessParkChoice['choice'] | undefined {
  if (picked && !PARK_MINOR_CHOICES.has(picked) && choices.some((c) => c.choice === picked)) {
    return picked
  }
  return PARK_OWN_ANSWER_CHOICES.find((c) => choices.some((offer) => offer.choice === c))
}

/** The offered choice an answer is on: its choice, and for a way on which one by its id. */
function offerKey(choice: string, recovery: string | undefined): string {
  return recovery ? `${choice}:${recovery}` : choice
}

function writtenKey(answer: ProcessManagerAnswer): string {
  return offerKey(answer.choice, answer.recovery)
}

function acceptOf(choices: readonly ProcessParkChoice[]): ProcessParkChoice | undefined {
  return choices.find((c) => c.choice === 'continue')
}

function choiceKey(offer: ProcessParkChoice): string {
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
  written?: ProcessManagerAnswer,
): ParkAnswerView {
  const confirm = PARK_ANSWER_CONFIRM[offer.choice]
  return {
    key,
    choice: offer.choice,
    label: written?.label ?? offer.label,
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
    ...(confirm ? { confirm } : {}),
  }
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
