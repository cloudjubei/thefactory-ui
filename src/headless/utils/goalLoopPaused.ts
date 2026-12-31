import { GOAL_LOOP_TEXT } from 'thefactory-tools/constants'
import { isSameGoalAgent } from 'thefactory-tools/utils'
import type {
  GoalAgentPicked,
  GoalLoopAnswer,
  GoalLoopView,
  GoalRoundPause,
  GoalRoundStepName,
  GoalRoundView,
} from 'thefactory-tools/types'
import { goalCapital } from './goalLoopFormat'
import { GOAL_LOOP_COPY, GOAL_ROUND_MEASURE_STEP } from './goalLoopViewConstants'
import type { GoalPausedRound } from './goalLoopViewTypes'

const { paused: COPY, roundName } = GOAL_LOOP_COPY
const [HOST_FAULT = ''] = GOAL_LOOP_TEXT.wait.hostFault('\n').split('\n')

const isPaused = (round: GoalRoundView): round is GoalPausedRound =>
  round.paused !== undefined && round.result === undefined

/** The round of a loop that stands still with its work kept; none while it works or once it ended. Pure. */
export function goalPausedRound({
  rounds,
}: Pick<GoalLoopView, 'rounds'>): GoalPausedRound | undefined {
  return rounds.find(isPaused)
}

/** The step a paused round goes on from. Pure. */
export function goalPausedStep({ steps }: Pick<GoalRoundView, 'steps'>): GoalRoundStepName {
  return steps.find(({ state }) => state === 'paused')?.name ?? 'Build'
}

const isBudgetSpent = ({ spentUsd, budgetUsd }: GoalLoopView): boolean => spentUsd >= budgetUsd

/** What a paused round still needs once nothing else is in its way; nothing where it goes on at once. */
function stillNeeded(loop: GoalLoopView, round: GoalPausedRound): string | undefined {
  const { when } = COPY
  if (goalPausedStep(round) === GOAL_ROUND_MEASURE_STEP) return undefined
  if (isBudgetSpent(loop)) return when.budget
  const { cause } = round.paused
  return cause === 'stopped' || cause === 'host-fault' ? undefined : when.agent
}

/** When a paused round goes on, in the words that end a sentence; `undefined` where it does not. Pure. */
export function goalRoundGoesOn(loop: GoalLoopView, round: GoalPausedRound): string | undefined {
  const { when } = COPY
  const { state, waits, work } = loop
  switch (state) {
    case 'reached':
      return undefined
    case 'stopped':
    case 'ended':
      return when.again
    case 'budget':
      return when.budget
    case 'working':
      if (work?.at === 'confirm') return when.afterSignOff(stillNeeded(loop, round))
      return (work?.at === 'bring-in' && stillNeeded(loop, round)) || when.soon
    case 'needs':
      if (waits?.kind === 'not-confirmed') return undefined
      if (waits?.kind === 'sign-off') return when.afterSignOff(stillNeeded(loop, round))
      return waits?.forAgent ? when.agent : when.goOn
  }
}

/** What an approval beside a paused round means for it: that it goes on, and what it still needs then. Pure. */
export function goalRoundAfterApproval(loop: GoalLoopView, round: GoalPausedRound): string {
  const needs = stillNeeded(loop, round)
  return needs ? ` ${needs}` : ''
}

/** Why a loop waits for the host, without the fixed words before the reason and those of its paused round after it. Pure. */
export function goalFaultReason(loop: Pick<GoalLoopView, 'rounds'>, text: string): string {
  const round = goalPausedRound(loop)
  const kept = round ? GOAL_LOOP_TEXT.wait.kept(round.n, goalPausedStep(round)) : ''
  const whole = kept && text.endsWith(kept) ? text.slice(0, -kept.length) : text
  return (whole.startsWith(HOST_FAULT) ? whole.slice(HOST_FAULT.length) : whole).trim()
}

/** Why a round stands still, as a person reads it. Pure. */
export function goalPauseReason(loop: GoalLoopView, { paused }: GoalPausedRound): string {
  if (paused.cause === 'spent' && isBudgetSpent(loop)) return COPY.budgetSpent
  return goalCapital(goalFaultReason(loop, paused.why))
}

/** The round an agent of the list came no further with, while the loop waits for an agent: only another one goes on with it. Pure. */
export function goalRoundGivenUpBy(
  { state, waits, agents }: Pick<GoalLoopView, 'state' | 'waits' | 'agents'>,
  agent: GoalAgentPicked,
): number | undefined {
  if (state !== 'needs' || !waits?.forAgent || waits.round === undefined) return undefined
  const held = agents.find((of) => isSameGoalAgent(of, agent))
  return held && !held.away ? waits.round : undefined
}

/** What the page of a run says while its round stands still; `undefined` for every other run. Pure. */
export function goalRoundPauseLine(
  answer: GoalLoopAnswer | undefined,
  runId: string,
): string | undefined {
  const loop = answer?.loop
  const round = loop && goalPausedRound(loop)
  if (!round || round.runId !== runId) return undefined
  const line = COPY.line(roundName(round.n), goalPausedStep(round))
  const when = goalRoundGoesOn(loop, round)
  return when ? COPY.lineOn(line, when) : COPY.lineKept(line)
}

/** The loop going on by itself again, with nothing asked of the person. Pure. */
export function goalLoopGoingOn(loop: GoalLoopView): GoalLoopView {
  const { waits: _waits, line: _line, work: _work, ...rest } = loop
  return { ...rest, state: 'working' }
}

/** The loop going on, its paused round at work again at the step it stood at, unless its budget holds that up. Pure. */
export function goalLoopCarriedOn(loop: GoalLoopView, now: number): GoalLoopView {
  const next = goalLoopGoingOn(loop)
  const round = goalPausedRound(loop)
  if (!round) return next
  const step = goalPausedStep(round)
  if (isBudgetSpent(loop) && step !== GOAL_ROUND_MEASURE_STEP) return next
  const { paused: _paused, ...open } = round
  const steps = round.steps.map((of) =>
    of.state === 'paused' ? { ...of, state: 'now' as const } : of,
  )
  const { n, costUsd, estimatedUsd, tried, runId } = round
  return {
    ...next,
    rounds: loop.rounds.map((of) => (of === round ? { ...open, steps } : of)),
    live: {
      round: n,
      step,
      detail: GOAL_LOOP_TEXT.progress.starting,
      since: now,
      costUsd,
      ...(estimatedUsd ? { estimatedUsd } : {}),
      ...(tried ? { tried } : {}),
      runId,
    },
  }
}

const isOpen = ({ result }: GoalRoundView): boolean => result === undefined

/** The loop with its round in progress standing still where it is, its work kept. Pure. */
export function withGoalRoundPaused(loop: GoalLoopView, paused: GoalRoundPause): GoalLoopView {
  const steps = (round: GoalRoundView): GoalRoundView['steps'] =>
    round.steps.map((step) => (step.state === 'now' ? { ...step, state: 'paused' } : step))
  return {
    ...loop,
    rounds: loop.rounds.map((round) =>
      isOpen(round) ? { ...round, paused, steps: steps(round) } : round,
    ),
  }
}

/** The loop with its paused round over, because the kept changes it was built on are given up. Pure. */
export function withGoalRoundGivenUp(loop: GoalLoopView, why: string, now: number): GoalLoopView {
  return {
    ...loop,
    rounds: loop.rounds.map((round) => {
      if (!isPaused(round)) return round
      const { paused: _paused, ...rest } = round
      const steps = round.steps.map((step, at): GoalRoundView['steps'][number] => {
        if (at === round.steps.length - 1) return { ...step, state: 'done' }
        return step.state === 'paused' ? { ...step, state: 'bad' } : step
      })
      return { ...rest, result: 'void', cause: 'rejected', why, endedAt: now, steps }
    }),
  }
}
