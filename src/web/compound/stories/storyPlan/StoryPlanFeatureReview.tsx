import type { SyntheticEvent } from 'react'

import { STORY_PLAN_REVIEW_COPY, type StoryPlanReview } from '../../../../headless'
import StoryPlanFieldBoxes from './StoryPlanFieldBoxes'
import StoryPlanQuestion from './StoryPlanQuestion'
import { storyPlanReviewFeature, storyPlanToneColor } from './storyPlanRow'

export type StoryPlanFeatureReviewProps = {
  review: Pick<
    StoryPlanReview,
    'view' | 'isOpen' | 'toggleOpen' | 'answer' | 'isOwnOpen' | 'setOwnOpen' | 'flash'
  >
  featureId: string
}

const keep = (e: SyntheticEvent) => e.stopPropagation()

/**
 * Under a feature's row while its story's plan waits: what the plan changes
 * on it, with Show what changes opening each field before and after, and the
 * planner's questions about it. Presses here stay here, never opening the row.
 * Native peer: `native/compound/stories/storyPlan/StoryPlanFeatureReview`.
 */
export default function StoryPlanFeatureReview({ review, featureId }: StoryPlanFeatureReviewProps) {
  const feature = storyPlanReviewFeature(review, featureId)
  if (!feature || (!feature.changeLine && feature.questions.length === 0)) return null
  const open = review.isOpen(feature.id)
  return (
    <div
      className="story-plan-review no-drag flex min-w-0 flex-col gap-2 pt-1"
      onClick={keep}
      onPointerDown={keep}
      onKeyDown={keep}
    >
      {feature.changeLine ? (
        <div
          className="flex flex-wrap items-center gap-2 text-[12.5px]"
          style={{ color: storyPlanToneColor('on_hold') }}
        >
          <span>{feature.changeLine}</span>
          {feature.changes ? (
            <button
              type="button"
              aria-expanded={open}
              className="text-(--accent-primary) hover:underline"
              onClick={() => review.toggleOpen(feature.id)}
            >
              {open ? STORY_PLAN_REVIEW_COPY.hideChanges : STORY_PLAN_REVIEW_COPY.showChanges}
            </button>
          ) : null}
        </div>
      ) : null}
      {open && feature.changes ? <StoryPlanFieldBoxes fields={feature.changes.fields} /> : null}
      {feature.questions.map((q) => (
        <StoryPlanQuestion key={q.id} question={q} review={review} />
      ))}
    </div>
  )
}
