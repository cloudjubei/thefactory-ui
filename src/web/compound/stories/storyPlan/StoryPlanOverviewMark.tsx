import { STORY_PLAN_OVERVIEW_TARGET, type StoryPlanReview } from '../../../../headless'
import { storyPlanTargetProps } from './storyPlanRow'

export type StoryPlanOverviewMarkProps = {
  review: Pick<StoryPlanReview, 'view' | 'overviewOpen' | 'toggleOverview' | 'flash'>
}

/**
 * On Overview's header while the story's plan waits and changes the story's
 * own fields: what it writes, e.g. Plan written, opening the change inside
 * Overview. Native peer: `native/compound/stories/storyPlan/StoryPlanOverviewMark`.
 */
export default function StoryPlanOverviewMark({ review }: StoryPlanOverviewMarkProps) {
  const overview = review.view?.overview
  if (!overview) return null
  const target = storyPlanTargetProps(review.flash, STORY_PLAN_OVERVIEW_TARGET)
  return (
    <button
      type="button"
      {...target}
      aria-expanded={review.overviewOpen}
      className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2 py-px text-[11px] font-semibold"
      style={{
        background: 'var(--status-review-soft-bg)',
        color: 'var(--status-review-soft-fg)',
        border: '1px solid var(--status-review-soft-border)',
        ...target.style,
        outlineOffset: 2,
      }}
      onClick={(e) => {
        e.stopPropagation()
        review.toggleOverview()
      }}
    >
      {overview.markLabel}
    </button>
  )
}
