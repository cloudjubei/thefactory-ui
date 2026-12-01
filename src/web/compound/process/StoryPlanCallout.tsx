import type { ProcessRun } from 'thefactory-tools/types'

import {
  STORY_PLAN_OPEN_RUN,
  storyPlanDecisions,
  storyPlanRunPhase,
  useProcessRun,
} from '../../../headless'
import PlanGateBlock from './PlanGateBlock'
import PlanGateDecisions from './PlanGateDecisions'

export type StoryPlanCalloutProps = {
  /** The story's planning run. */
  run: Pick<ProcessRun, 'id' | 'projectId' | 'storyId' | 'status' | 'park' | 'ledger' | 'updatedAt'>
  /** Open the run, whose gate holds the plan's answers. */
  onOpenRun: (runId: string) => void
}

/**
 * On a story being planned: where its planning run stands, the story as it
 * would be after the plan with its questions to answer, and the gate's three
 * answers — sent to the run's own gate, shown at once and held while they go,
 * so a second press sends nothing. The button opens the run.
 * Native peer: `native/compound/process/StoryPlanCallout`.
 */
export default function StoryPlanCallout({ run, onOpenRun }: StoryPlanCalloutProps) {
  const live = useProcessRun(run.id)
  const current = live.run ?? run
  const ready = storyPlanRunPhase(current) === 'ready'
  const decisions = storyPlanDecisions(storyPlanRunPhase(current), live.answering?.choice)
  return (
    <div
      className="flex flex-col gap-2 rounded-lg p-3"
      style={{
        background: 'var(--status-review-soft-bg)',
        border: '1px solid var(--status-review-soft-border)',
      }}
    >
      <PlanGateBlock run={current} />
      <PlanGateDecisions
        decisions={decisions}
        onDecide={(choice, note) => void live.resume(choice, note)}
      />
      <button
        type="button"
        className="self-start rounded-md px-2.5 py-1 text-[12px] font-medium text-(--accent-soft-fg)"
        style={{
          background: 'var(--accent-soft-bg)',
          border: '1px solid var(--accent-soft-border)',
        }}
        onClick={() => onOpenRun(run.id)}
      >
        {ready ? STORY_PLAN_OPEN_RUN.ready : STORY_PLAN_OPEN_RUN.other}
      </button>
    </div>
  )
}
