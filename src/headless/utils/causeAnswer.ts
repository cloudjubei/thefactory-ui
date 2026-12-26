import type { WorkScope } from 'thefactory-tools/types'

import { stopMovedOn } from '../api/stopMovedOn'
import type { ToastMessage } from '../hooks/useToastQueue'
import type {
  CauseAnswered,
  CauseAnswersSent,
  CauseCard,
  CauseMissedRun,
  CauseMissWhy,
  CauseRunStand,
  SentCauseAnswer,
} from './causeAnswerTypes'
import { SUPERVISOR_CAUSE_COPY } from './supervisorCauseAskConstants'
import { supervisorCauseFor } from './supervisorCauseAsk'
import type { SupervisorCauseAskView } from './supervisorCauseAskTypes'

/** Why a run did not take an answer: only a refusal that names the stop as gone says it had moved on. Pure. */
export function causeMissWhy(err: unknown): CauseMissWhy {
  return stopMovedOn(err) ? 'moved-on' : 'failed'
}

/** What a run that missed an answer for several says, in a line. Pure. */
export function causeMissedLine({ title, why }: Pick<CauseMissedRun, 'title' | 'why'>): string {
  return why === 'moved-on'
    ? SUPERVISOR_CAUSE_COPY.movedOn(title)
    : SUPERVISOR_CAUSE_COPY.notSent(title)
}

/**
 * The app's message about a run that missed an answer for several, for when no
 * card is there to say it: the card's words, until the person closes it. Pure.
 */
export function causeMissedToast(
  run: CauseMissedRun,
  onOpenRun: (runId: string, scope: WorkScope) => void,
): ToastMessage {
  return {
    description: causeMissedLine(run),
    variant: run.why === 'moved-on' ? 'warning' : 'error',
    durationMs: 0,
    signedInOnly: true,
    action: {
      label: SUPERVISOR_CAUSE_COPY.openRun,
      onClick: () => onOpenRun(run.runId, run.scope),
    },
  }
}

export const NO_CAUSE_ANSWERS: CauseAnswersSent = { answers: [], runs: {} }

/** Whether a run can be answered: not while an answer is on its way, nor once its stop was answered or gone. Pure. */
export function causeRunOffered({ runs }: CauseAnswersSent, askKey: string): boolean {
  const stand = runs[askKey]
  return !stand || stand.how === 'failed'
}

/** The runs of an answer it is still the last one for several of, with where each stands. */
function runsOf({ runs }: CauseAnswersSent, { id, cause }: SentCauseAnswer) {
  return cause.runs.flatMap((run) => {
    const stand = runs[run.ask.key]
    return stand?.answer === id ? [{ run, stand }] : []
  })
}

/** An answer went to several runs, from the card their cause is offered on. Pure. */
export function withCauseAnswer(
  sent: CauseAnswersSent,
  cause: SupervisorCauseAskView,
  label: string,
): { sent: CauseAnswersSent; id: number } {
  const id = sent.answers.length
  const going = cause.runs.map(({ ask }) => [ask.key, { how: 'going', answer: id }] as const)
  return {
    id,
    sent: {
      answers: [...sent.answers, { id, card: offeredCardKey(sent, cause.key), cause, label }],
      runs: { ...sent.runs, ...Object.fromEntries(going) },
    },
  }
}

/** Every run of an answer for several has replied, in view of its card or not. Pure. */
export function withCauseReplies(
  sent: CauseAnswersSent,
  id: number,
  replies: Readonly<Record<string, 'taken' | CauseMissWhy>>,
  inView: boolean,
): CauseAnswersSent {
  const settled = Object.entries(replies).map(([key, how]) => [key, { how, answer: id }] as const)
  return {
    answers: inView
      ? sent.answers
      : sent.answers.map((answer) => (answer.id === id ? { ...answer, told: true } : answer)),
    runs: { ...sent.runs, ...Object.fromEntries(settled) },
  }
}

/** Where one run answered alone stands now. Pure. */
export function withRunAnswer(
  sent: CauseAnswersSent,
  askKey: string,
  how: CauseRunStand['how'],
): CauseAnswersSent {
  const answer = sent.runs[askKey]?.answer
  return {
    ...sent,
    runs: {
      ...sent.runs,
      [askKey]: { how, alone: true, ...(answer === undefined ? {} : { answer }) },
    },
  }
}

/** The runs an answer for several missed and that took none since, once every run replied; none before. Pure. */
export function causeMissedRuns(sent: CauseAnswersSent, answer: SentCauseAnswer): CauseMissedRun[] {
  const runs = runsOf(sent, answer)
  if (runs.some(({ stand }) => stand.how === 'going' && !stand.alone)) return []
  return runs.flatMap(({ run: { runId, title, scope }, stand: { how } }) =>
    how === 'going' || how === 'taken' ? [] : [{ runId, title, scope, why: how }],
  )
}

/** What an answer sent to all the runs on a cause says on its card. Pure. */
export function causeAnsweredLine(count: number, { label, taken }: CauseAnswered): string {
  return taken < count
    ? SUPERVISOR_CAUSE_COPY.answeredSome(taken, count, label)
    : count === 1
      ? SUPERVISOR_CAUSE_COPY.answeredOne(label)
      : SUPERVISOR_CAUSE_COPY.answered(count, label)
}

/** The card a cause is offered on: another once an answer for several went from the one before. */
function offeredCardKey({ answers }: CauseAnswersSent, causeKey: string): string {
  const before = answers.filter(({ cause }) => cause.key === causeKey).length
  return before === 0 ? causeKey : `${causeKey}:again:${before}`
}

/** The causes with a run still to answer, each for those runs alone. Pure. */
export function causesOffered(
  live: readonly SupervisorCauseAskView[],
  sent: CauseAnswersSent,
): SupervisorCauseAskView[] {
  return live.flatMap((cause) => {
    const open = cause.runs.filter(({ ask }) => causeRunOffered(sent, ask.key))
    return open.length > 0 ? [supervisorCauseFor(cause, open)] : []
  })
}

/**
 * The cause cards of the Asks list. Each answer for several keeps the card it
 * went from, as it was sent, while it is on its way and while a run it missed
 * is still without one, whatever leaves the list; the runs still to answer are
 * offered on a card of their own. Pure.
 */
export function causeCardsShown(
  live: readonly SupervisorCauseAskView[],
  sent: CauseAnswersSent,
): CauseCard[] {
  const kept = sent.answers.flatMap((answer): CauseCard[] => {
    if (answer.told) return []
    const { card, cause, label } = answer
    const missed = causeMissedRuns(sent, answer)
    const stands = runsOf(sent, answer).flatMap(({ stand }) => (stand.alone ? [] : [stand.how]))
    const going = stands.includes('going')
    const taken = going ? cause.count : stands.filter((how) => how === 'taken').length
    return going || missed.length > 0
      ? [{ key: card, cause, answered: { label, taken, missed } }]
      : []
  })
  const offered = causesOffered(live, sent).map((cause) => ({
    key: offeredCardKey(sent, cause.key),
    cause,
  }))
  return [...kept, ...offered]
}
