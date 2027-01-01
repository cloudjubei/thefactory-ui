import type { GoalAgentTally } from 'thefactory-tools/types'
import { costChipLabel, formatCostUSD } from './costDetails'
import { goalCost } from './goalLoopFormat'
import { GOAL_LOOP_COPY } from './goalLoopViewConstants'
import type { GoalAgentWork } from './goalLoopViewTypes'
import { processGroupWorkMs } from './processGroupView'
import { processTimeDetailsView } from './processTimeDetails'
import { formatProcessDuration } from './processView'

const COPY = GOAL_LOOP_COPY.agents.work
/** Less than this of a cost is a matter of rounding. */
const HALF_A_CENT = 0.005

/** How many rounds an agent worked on, and how many attempts it took. */
function countOf({ rounds, attempts, isPartial }: GoalAgentTally): string {
  const [first] = rounds
  const worked =
    rounds.length === 1 && first !== undefined ? COPY.round(first) : COPY.rounds(rounds.length)
  if (attempts === 0) return worked
  const tried = COPY.attempts(attempts)
  return `${worked} · ${isPartial ? COPY.atLeast(tried) : tried}`
}

/** What of the cost stands in none of its rows: the attempt at work, an estimate, or a run that is gone. */
function costNoteOf(tally: GoalAgentTally): string | undefined {
  const { byModel = [], usedUsd, estimatedUsd, isPartial, ticking } = tally
  if (byModel.length === 0) return undefined
  const detailed = byModel.reduce((sum, row) => sum + (row.listCostUsd ?? row.costUsd ?? 0), 0)
  const rest = usedUsd - detailed
  if (rest < HALF_A_CENT) return undefined
  const isOnlyAtWork = ticking && !estimatedUsd && !isPartial
  return (isOnlyAtWork ? COPY.atWork : COPY.noDetails)(formatCostUSD(rest) ?? '')
}

/**
 * What an agent did in a loop as its row shows it, with the clock carried on
 * while it is at work. Its cost is all it used at list value, the attempt at work
 * included: a plan's own charge is never known. Absent when it did nothing. Pure.
 */
export function goalAgentWork(
  tally: GoalAgentTally | undefined,
  now: number,
): GoalAgentWork | undefined {
  if (!tally) return undefined
  const { usedUsd, estimatedUsd, attempts, time, byModel } = tally
  const workMs = processGroupWorkMs(tally, now) ?? 0
  const costLabel = usedUsd > 0 ? goalCost(usedUsd, estimatedUsd) : costChipLabel(tally)
  const timeDetails = processTimeDetailsView(time, workMs)
  const costNote = costNoteOf(tally)
  return {
    facts: {
      ...(attempts > 0 && workMs > 0
        ? {
            durationLabel: formatProcessDuration(workMs),
            ...(timeDetails ? { timeDetails } : {}),
          }
        : {}),
      ...(costLabel ? { costLabel, ...(byModel ? { cost: tally } : {}) } : {}),
    },
    count: countOf(tally),
    timeTitle: COPY.timeTitle,
    costTitle: COPY.costTitle,
    ...(costNote ? { costNote } : {}),
  }
}
