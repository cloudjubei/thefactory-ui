import type {
  ProcessIntegrationDecision,
  ProcessResumeChoice,
  ProcessRun,
  ProcessRunCursor,
  ProcessWorkBranch,
} from 'thefactory-tools/types'
import {
  isProcessIntegrationRequired,
  isProcessRepoFree,
  processRunCommittedNothingApprovable,
} from 'thefactory-tools/utils'

import type { ParkAnswerView, ParkAnswersView } from './processParkAnswersTypes'
import {
  PROCESS_ANSWER_CONTINUES,
  PROCESS_ANSWER_PENDING_BY_HAND,
  PROCESS_ANSWER_PENDING_BASE,
  PROCESS_ANSWER_PENDING_BASE_UNNAMED,
  PROCESS_ANSWER_PENDING_FALLBACK,
  PROCESS_ANSWER_PENDING_LINES,
  PROCESS_FINISH_BY_HAND,
} from './processRunAnswerConstants'
import type { ProcessAnswerInFlight, ProcessRunAnswering } from './processRunAnswerTypes'

/**
 * The answer a stop is sent with, as it is held while on its way: an approval
 * that chose no way of bringing the work in is `wayless`, so a sign-off whose
 * branch committed nothing reads as done at once ({@link optimisticAnsweredRun}). Pure.
 */
export function processResumeAnswer(
  choice: ProcessResumeChoice,
  recovery?: string,
  integration?: ProcessIntegrationDecision,
  pressed?: string,
): Pick<ProcessAnswerInFlight, 'choice' | 'recovery' | 'pressed' | 'wayless'> & {
  choice: ProcessResumeChoice
} {
  return {
    choice,
    ...(recovery ? { recovery } : {}),
    ...(pressed ? { pressed } : {}),
    ...(choice === 'approve' && !integration ? { wayless: true as const } : {}),
  }
}

/**
 * A stopped run as it reads the moment its stop is answered, before the host
 * replies: going on from the step it stopped at, its stop gone — or, approved
 * at a gate that ends it with nothing to bring into a repo
 * ({@link approvedDone}), done. `undefined` where nothing can be assumed — an
 * answer that may end the run or decide where it goes, any other answer at a
 * gate, a run that is not stopped, or one whose stop belongs to a nested run.
 * `wayless`: the approval chose no way of bringing work in. Pure.
 */
export function optimisticAnsweredRun<T extends ProcessRun>(
  run: T,
  choice: ProcessResumeChoice,
  answer: { wayless?: boolean } = {},
): T | undefined {
  const park = run.park
  if (run.status !== 'parked' || !park || park.childRunId) return undefined
  if (park.reason === 'gate') {
    return choice === 'approve' ? approvedDone(run, answer.wayless === true) : undefined
  }
  if (!PROCESS_ANSWER_CONTINUES.has(choice)) return undefined
  return goingOn(run)
}

/**
 * A run approved at its gate, done, when the approval ends it and brings
 * nothing into a repo: a root run — no group's leg — with only a cleanup
 * after the gate, of a process that changes no repo or on no work branch, or
 * approved with no way chosen where its branch committed nothing. `undefined`
 * for any other approval. Pure.
 */
function approvedDone<T extends ProcessRun>(run: T, wayless: boolean): T | undefined {
  const stepId = run.park?.stepId
  if (!stepId || run.parentRunId || !processRunCommittedNothingApprovable(run, stepId)) {
    return undefined
  }
  const bringsIn = isProcessIntegrationRequired(run, stepId)
  if (bringsIn && !wayless) return undefined
  if (!bringsIn && run.workBranch && !isProcessRepoFree(run.plan)) return undefined
  const { park, cursor: _cursor, ...rest } = run
  const latest = run.ledger.filter((e) => e.stepId === stepId).at(-1)
  const ledger = run.ledger.map((entry) =>
    entry === latest ? { ...entry, status: 'done' as const, outcome: 'passed' as const } : entry,
  )
  return {
    ...rest,
    status: 'succeeded',
    ledger,
    ...(bringsIn
      ? { integration: { status: 'already-landed', committedNothing: true, at: park!.parkedAt } }
      : {}),
  } as T
}

/**
 * A parent run as it reads while the nested run its stop mirrors is shown
 * going on: going on too, from the step that holds the nested run. The parent
 * itself whenever `nested` is not that run, or still reads stopped. Pure.
 */
export function optimisticMirrorRun<T extends ProcessRun>(
  parent: T,
  nested: Pick<ProcessRun, 'id' | 'status' | 'park'> | undefined,
): T {
  const mirrored = parent.park?.childRunId
  if (!nested || !mirrored || mirrored !== nested.id) return parent
  if (parent.status !== 'parked' || nested.status !== 'running' || nested.park) return parent
  return goingOn(parent)
}

/**
 * The answer on its way for a run, with the run as it stands at the stop it
 * answers — nothing once the run holds another stop, or none. Pure.
 */
export function processRunAnswering<T extends ProcessRun>(
  run: T | undefined,
  inFlight: ProcessAnswerInFlight | undefined,
): ProcessRunAnswering<T> | undefined {
  if (!run?.park || !inFlight || run.park.parkedAt !== inFlight.parkedAt) return undefined
  return { ...inFlight, stopped: run }
}

/**
 * A stopped run as it reads the moment a person says they finished its step
 * themselves — or the step holding the nested run whose stop it shows: going
 * on from the later step they chose, its stop gone. `undefined` for a run not
 * stopped at a step. Pure.
 */
export function optimisticHandFinishedRun<T extends ProcessRun>(
  run: T,
  toStepId: string,
): T | undefined {
  if (run.status !== 'parked' || !run.park?.stepId) return undefined
  return goingOn(run, toStepId)
}

/**
 * The run to show while an answer is on its way: going on where that can be
 * assumed, else the record as it is. Pure.
 */
export function processRunShownWhileAnswering<T extends ProcessRun>(
  run: T | undefined,
  answering: ProcessRunAnswering<T> | undefined,
): T | undefined {
  if (!run || !answering) return run
  if (answering.choice === PROCESS_FINISH_BY_HAND) {
    return answering.toStepId ? (optimisticHandFinishedRun(run, answering.toStepId) ?? run) : run
  }
  return (
    optimisticAnsweredRun(run, answering.choice, {
      ...(answering.wayless ? { wayless: true } : {}),
    }) ?? run
  )
}

/**
 * Whether the run shown while an answer is on its way already reads as done by
 * it ({@link optimisticAnsweredRun}): its stop's card then goes, with nothing
 * left to answer. Pure.
 */
export function processRunAnsweredDone(
  shown: Pick<ProcessRun, 'status'>,
  answering: Pick<ProcessAnswerInFlight, 'choice'> | undefined,
): boolean {
  return answering !== undefined && shown.status === 'succeeded'
}

/**
 * Whether a record just read or pushed is older than the one held, so it must
 * not replace it. A record as new as the one held, or either without a time,
 * is taken. Pure.
 */
export function processRunRecordIsStale(
  held: Partial<Pick<ProcessRun, 'updatedAt'>> | undefined,
  incoming: Partial<Pick<ProcessRun, 'updatedAt'>>,
): boolean {
  if (held?.updatedAt === undefined || incoming.updatedAt === undefined) return false
  return incoming.updatedAt < held.updatedAt
}

/** What the stop's card says in place of its headline while an answer is on its way. Pure. */
export function processAnswerPendingLine(
  answer: Pick<ProcessAnswerInFlight, 'choice' | 'recovery'>,
  run: { workBranch?: Pick<ProcessWorkBranch, 'baseRef'> },
): string {
  if (answer.recovery) return PROCESS_ANSWER_PENDING_FALLBACK
  if (answer.choice === PROCESS_FINISH_BY_HAND) return PROCESS_ANSWER_PENDING_BY_HAND
  if (answer.choice === 'update-base') {
    return PROCESS_ANSWER_PENDING_BASE(
      run.workBranch?.baseRef ?? PROCESS_ANSWER_PENDING_BASE_UNNAMED,
    )
  }
  return PROCESS_ANSWER_PENDING_LINES[answer.choice] ?? PROCESS_ANSWER_PENDING_FALLBACK
}

/**
 * Which of a stop's answers is the one on its way, by its key: the one that was
 * pressed, else — an answer in the person's own words — one on its choice that
 * carries none; none when the stop does not offer it. A way on the stopped step offers is sent as `retry` with its id. Pure.
 */
export function parkPendingAnswerKey(
  view: ParkAnswersView,
  answer: Pick<ProcessAnswerInFlight, 'choice' | 'recovery' | 'pressed'> | undefined,
): string | undefined {
  if (!answer) return undefined
  const sends = (one: ParkAnswerView) =>
    one.choice === 'recover'
      ? answer.choice === 'retry' &&
        answer.recovery !== undefined &&
        one.offer.recovery?.id === answer.recovery
      : answer.recovery === undefined && one.choice === answer.choice
  const sent = [...view.answers, ...view.minor].filter(sends)
  const shown =
    sent.find((one) => one.key === answer.pressed) ??
    sent.find((one) => one.note === undefined) ??
    sent[0]
  return shown?.key
}

function goingOn<T extends ProcessRun>(run: T, stepId = run.park?.stepId): T {
  const { park: _park, ...rest } = run
  const cursor = cursorAt(run, stepId)
  return { ...rest, status: 'running', ...(cursor ? { cursor } : {}) } as T
}

function cursorAt(run: ProcessRun, stepId: string | undefined): ProcessRunCursor | undefined {
  if (!stepId || run.cursor?.stepId === stepId) return run.cursor
  const latest = run.ledger.filter((entry) => entry.stepId === stepId).at(-1)
  return { stepId, iteration: latest?.iteration ?? 1 }
}
