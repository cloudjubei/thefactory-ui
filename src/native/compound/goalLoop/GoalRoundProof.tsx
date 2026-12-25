import type { GoalRoundEvidence, UseGoalLoop } from '../../../headless'
import GoalLoopDiff from './GoalLoopDiff'
import GoalLoopFact, { GoalTests } from './GoalLoopFact'
import GoalLoopText from './GoalLoopText'
import GoalLookFirst from './GoalLookFirst'

export type GoalRoundProofProps = {
  round: GoalRoundEvidence
} & Pick<UseGoalLoop, 'diffOf' | 'readDiff'>

/** Native peer of web's `GoalRoundProof`: what to look at first, its tests, the reviewer's words and its change. */
export default function GoalRoundProof({ round, diffOf, readDiff }: GoalRoundProofProps) {
  const { first, repaired, lost, review, diff } = round
  return (
    <>
      {first ? <GoalLookFirst {...first} /> : null}
      {repaired ? <GoalTests {...repaired} tone="good" /> : null}
      {lost ? <GoalTests {...lost} tone="bad" /> : null}
      {review ? (
        <GoalLoopFact title={review.title}>
          <GoalLoopText>{review.text}</GoalLoopText>
        </GoalLoopFact>
      ) : null}
      {diff ? (
        <GoalLoopDiff key={round.n} state={diffOf(diff)} onReadAgain={() => readDiff(diff)} />
      ) : null}
    </>
  )
}
