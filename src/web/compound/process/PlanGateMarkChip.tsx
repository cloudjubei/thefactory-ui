import type { StoryPlanFeatureMark } from 'thefactory-tools/types'

import { STORY_PLAN_MARK_LABELS, STORY_PLAN_MARK_TONES } from '../../../headless'

export type PlanGateMarkChipProps = {
  mark: StoryPlanFeatureMark
}

/**
 * What a plan does to a feature — new, changed, dropped or unchanged — as the
 * plan gate marks it. Native peer: `native/compound/process/PlanGateMarkChip`.
 */
export default function PlanGateMarkChip({ mark }: PlanGateMarkChipProps) {
  const tone = STORY_PLAN_MARK_TONES[mark]
  return (
    <span
      className="shrink-0 rounded-full px-2 py-px text-[10.5px] font-semibold uppercase tracking-wide"
      style={{
        background: `var(--status-${tone}-soft-bg)`,
        color: `var(--status-${tone}-soft-fg)`,
        border: `1px solid var(--status-${tone}-soft-border)`,
      }}
    >
      {STORY_PLAN_MARK_LABELS[mark]}
    </span>
  )
}
