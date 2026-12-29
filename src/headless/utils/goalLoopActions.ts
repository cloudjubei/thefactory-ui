import type { GoalLoopView, GoalRoundView } from 'thefactory-tools/types'
import { GOAL_LOOP_COPY, GOAL_ROUND_MEASURE_STEP } from './goalLoopViewConstants'
import { goalLoopCanStop } from './goalLoopView'
import type { GoalLoopAction } from './goalLoopViewTypes'

const { stop, signOff } = GOAL_LOOP_COPY

/** The loop going on by itself again, with nothing asked of the person. */
function goingOn(loop: GoalLoopView): GoalLoopView {
  const { waits: _waits, line: _line, work: _work, ...rest } = loop
  return { ...rest, state: 'working' }
}

/** The kept rounds of these numbers taken off, and the goal's number back to where they began. */
function takenOff(loop: GoalLoopView, rounds: readonly number[], why: string): GoalLoopView {
  const off = loop.rounds.filter((r) => rounds.includes(r.n) && r.result === 'kept')
  const first = off.sort((a, b) => a.n - b.n)[0]
  if (!first) return loop
  return {
    ...loop,
    now: first.before,
    rounds: loop.rounds.map((r) => (off.includes(r) ? { ...r, result: 'dropped', why } : r)),
  }
}

/** The kept rounds of these numbers in the project. */
const broughtIn = (loop: GoalLoopView, rounds: readonly number[]): GoalLoopView => ({
  ...loop,
  rounds: loop.rounds.map((r) =>
    rounds.includes(r.n) && r.result === 'kept' ? { ...r, broughtIn: true } : r,
  ),
})

/** The steps of a round dropped where it stood: it has its verdict, and was not measured. */
const droppedSteps = (steps: GoalRoundView['steps']): GoalRoundView['steps'] =>
  steps.map((step, at) => {
    if (at === steps.length - 1) return { ...step, state: 'done' }
    if (step.state !== 'now') return step
    return { ...step, state: step.name === GOAL_ROUND_MEASURE_STEP ? 'off' : 'done' }
  })

function stopped(loop: GoalLoopView, now: number): GoalLoopView {
  if (!goalLoopCanStop(loop)) return loop
  const { live: _live, waits: _waits, work: _work, signOffIn: _signOffIn, ...rest } = loop
  const drop = (round: GoalRoundView): GoalRoundView =>
    round.result
      ? round
      : {
          ...round,
          result: 'dropped',
          why: stop.roundWhy,
          endedAt: now,
          steps: droppedSteps(round.steps),
        }
  return { ...rest, state: 'stopped', line: stop.line, rounds: loop.rounds.map(drop) }
}

/**
 * A loop as it is once the person's action went through, shown until the
 * backend answers. An action the loop is past already changes nothing, so the
 * backend's own answer arriving first never doubles it. Pure.
 */
export function applyGoalLoopAction(
  loop: GoalLoopView,
  action: GoalLoopAction,
  now: number,
): GoalLoopView {
  if (loop.id !== action.loopId) return loop
  switch (action.kind) {
    case 'stop':
      return stopped(loop, now)
    case 'revive':
      return loop.state === 'stopped' || loop.state === 'ended' ? goingOn(loop) : loop
    case 'budget':
      if (loop.budgetUsd >= action.toUsd) return loop
      return {
        ...(loop.state === 'budget' ? goingOn(loop) : loop),
        budgetUsd: action.toUsd,
      }
    case 'go-on':
      return loop.waits?.kind === 'host-fault' || loop.waits?.kind === 'not-confirmed'
        ? goingOn(loop)
        : loop
    case 'sign-off': {
      const pack = loop.waits?.signOff
      if (!pack || pack.confirmation.commit !== action.commit) return loop
      if (action.choice === 'reject') {
        return goingOn(takenOff(loop, pack.rounds, signOff.rejectedWhy(action.note)))
      }
      const next = goingOn(broughtIn(loop, pack.rounds))
      if (pack.after <= loop.target) return { ...next, state: 'reached' }
      return { ...next, work: { at: 'bring-in', since: now, steps: [] } }
    }
  }
}

/** Whether two actions are the same one, asked twice. Pure. */
export function sameGoalLoopAction(a: GoalLoopAction, b: GoalLoopAction): boolean {
  return a.kind === b.kind && a.loopId === b.loopId
}

/** Stop and start again undo each other: one is sent only once the other has settled. Pure. */
export function goalLoopActionWaits(action: GoalLoopAction): boolean {
  return action.kind === 'stop' || action.kind === 'revive'
}
