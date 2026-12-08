import type { StoryPlanReview } from '../../../../headless'

export type StoryPlanHiddenNoteProps = {
  review: Pick<StoryPlanReview, 'hiddenLine' | 'setOnly'>
}

/**
 * On the Features header while the plan's switch hides the features it leaves
 * alone: how many, and a press shows them all. Native peer:
 * `native/compound/stories/storyPlan/StoryPlanHiddenNote`.
 */
export default function StoryPlanHiddenNote({ review }: StoryPlanHiddenNoteProps) {
  if (!review.hiddenLine) return null
  return (
    <button
      type="button"
      className="text-[12.5px] text-(--text-muted) hover:underline"
      onClick={() => review.setOnly(false)}
    >
      {review.hiddenLine}
    </button>
  )
}
