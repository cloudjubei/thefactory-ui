import { GOAL_LOOP_TEXT } from 'thefactory-tools/constants'
import type { GoalLoopView } from 'thefactory-tools/types'
import { isSameGoalAgent } from 'thefactory-tools/utils'
import { withGoalAgents, withGoalAgentTried, withGoalAgentsBack } from './goalLoopAgents'
import {
  goalLoopCarriedOn,
  goalLoopGoingOn,
  withGoalRoundGivenUp,
  withGoalRoundPaused,
} from './goalLoopPaused'
import { GOAL_LOOP_COPY } from './goalLoopViewConstants'
import { goalLoopCanStop } from './goalLoopView'
import type { GoalLoopAction } from './goalLoopViewTypes'

const { stop, signOff } = GOAL_LOOP_COPY
const { stopped: STOPPED, builtOnRejected, builtOnNotConfirmed } = GOAL_LOOP_TEXT.round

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

function stopped(loop: GoalLoopView, now: number): GoalLoopView {
  if (!goalLoopCanStop(loop)) return loop
  const { live: _live, waits: _waits, work: _work, signOffIn: _signOffIn, ...rest } = loop
  const paused = { cause: 'stopped', why: STOPPED, since: now } as const
  return withGoalRoundPaused({ ...rest, state: 'stopped', line: stop.line }, paused)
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
      return loop.state === 'stopped' || loop.state === 'ended'
        ? goalLoopCarriedOn(loop, now)
        : loop
    case 'budget': {
      if (loop.budgetUsd >= action.toUsd) return loop
      const raised = { ...loop, budgetUsd: action.toUsd }
      const isEnough = loop.state === 'budget' && action.toUsd > loop.spentUsd
      return isEnough ? goalLoopCarriedOn(raised, now) : raised
    }
    case 'go-on': {
      const kind = loop.waits?.kind
      if (kind === 'host-fault') return goalLoopCarriedOn(withGoalAgentsBack(loop), now)
      if (kind !== 'not-confirmed') return loop
      return goalLoopGoingOn(
        withGoalRoundGivenUp(withGoalAgentsBack(loop), builtOnNotConfirmed, now),
      )
    }
    case 'agents':
      return withGoalAgents(loop, action.rows, now)
    case 'try-again':
      return withGoalAgentTried(loop, action.agent, now)
    case 'sign-off': {
      const pack = loop.waits?.signOff
      if (!pack || pack.confirmation.commit !== action.commit) return loop
      if (action.choice === 'reject') {
        const off = takenOff(loop, pack.rounds, signOff.rejectedWhy(action.note))
        return goalLoopGoingOn(withGoalRoundGivenUp(off, builtOnRejected, now))
      }
      const next = goalLoopGoingOn(broughtIn(loop, pack.rounds))
      if (pack.after <= loop.target) return { ...next, state: 'reached' }
      return { ...next, work: { at: 'bring-in', since: now, steps: [] } }
    }
  }
}

/** Whether two actions are the same one, asked twice; a list saved is another one each time. Pure. */
export function sameGoalLoopAction(a: GoalLoopAction, b: GoalLoopAction): boolean {
  if (a.kind === 'agents' || b.kind === 'agents') return false
  if (a.kind === 'try-again' && b.kind === 'try-again' && !isSameGoalAgent(a.agent, b.agent)) {
    return false
  }
  return a.kind === b.kind && a.loopId === b.loopId
}

/** Stop and start again undo each other: one is sent only once the other has settled. Pure. */
export function goalLoopActionWaits(action: GoalLoopAction): boolean {
  return action.kind === 'stop' || action.kind === 'revive'
}
