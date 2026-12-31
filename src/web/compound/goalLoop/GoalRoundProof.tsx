import type { GoalRoundEvidence, UseGoalLoop } from '../../../headless'
import GoalLoopDiff from './GoalLoopDiff'
import GoalLoopFact, { GoalTests } from './GoalLoopFact'
import GoalLookFirst from './GoalLookFirst'

export type GoalRoundProofProps = {
  round: GoalRoundEvidence
  /** Starts with its change on the screen. */
  open?: boolean
} & Pick<UseGoalLoop, 'diffOf' | 'readDiff'>

/** What a round shows for itself: the agents that worked on it where there were several, what to look at first, its tests, the reviewer's words and its change. */
export default function GoalRoundProof({
  round,
  open = false,
  diffOf,
  readDiff,
}: GoalRoundProofProps) {
  const { agents, first, repaired, lost, review, diff } = round
  return (
    <>
      {agents ? (
        <GoalLoopFact title={agents.title}>
          {agents.lines.map((line, i) => (
            <p key={i} className="m-0 leading-normal">
              {line}
            </p>
          ))}
        </GoalLoopFact>
      ) : null}
      {first ? <GoalLookFirst {...first} /> : null}
      {repaired ? <GoalTests {...repaired} tone="good" /> : null}
      {lost ? <GoalTests {...lost} tone="bad" /> : null}
      {review ? (
        <GoalLoopFact title={review.title}>
          <p className="m-0 leading-normal">{review.text}</p>
        </GoalLoopFact>
      ) : null}
      {diff ? (
        <GoalLoopDiff
          key={round.n}
          state={diffOf(diff)}
          open={open}
          onReadAgain={() => readDiff(diff)}
        />
      ) : null}
    </>
  )
}
