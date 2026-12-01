import type { ProcessRun } from 'thefactory-tools/types'

import { storyPlanRunPhase, useStoryPlan } from '../../../headless'
import PlanGatePanel from './PlanGatePanel'

export type PlanGateBlockProps = {
  run: Pick<ProcessRun, 'projectId' | 'storyId' | 'status' | 'park' | 'ledger' | 'updatedAt'>
}

/**
 * A planning run's plan, read for its story and drawn at its gate: answers to
 * its questions save at once and roll back when refused. The gate's own
 * answers are the stop's buttons below it.
 */
export default function PlanGateBlock({ run }: PlanGateBlockProps) {
  const plan = useStoryPlan(run.projectId, run.storyId, run.updatedAt)
  return (
    <PlanGatePanel
      view={plan.view}
      phase={storyPlanRunPhase(run)}
      answering={plan.answering}
      onAnswer={(questionId, answer) => void plan.answer(questionId, answer)}
      error={plan.error}
    />
  )
}
