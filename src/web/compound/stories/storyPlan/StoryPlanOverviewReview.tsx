import { STORY_PLAN_GATE_COPY, type StoryPlanReview } from '../../../../headless'
import StoryPlanQuestion from './StoryPlanQuestion'

export type StoryPlanOverviewReviewProps = {
  review: Pick<
    StoryPlanReview,
    'view' | 'overviewOpen' | 'answer' | 'isOwnOpen' | 'setOwnOpen' | 'flash'
  >
}

/**
 * Inside Overview while the story's plan waits: once its mark is opened, each
 * story field the plan changes, what it was struck through and what it is
 * now; and the planner's questions about the story as a whole. Native peer:
 * `native/compound/stories/storyPlan/StoryPlanOverviewReview`.
 */
export default function StoryPlanOverviewReview({ review }: StoryPlanOverviewReviewProps) {
  const view = review.view
  if (!view) return null
  const spec = review.overviewOpen ? (view.overview?.spec ?? []) : []
  if (spec.length === 0 && view.storyQuestions.length === 0) return null
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {spec.length > 0 ? (
        <div
          className="flex max-w-[720px] flex-col gap-2 rounded-md px-2.5 py-2 text-[12.5px]"
          style={{
            background: 'var(--status-review-soft-bg)',
            border: '1px solid var(--status-review-soft-border)',
          }}
        >
          {spec.map((row) => (
            <div key={row.field} className="flex min-w-0 flex-col gap-0.5">
              <span className="font-semibold text-(--text-primary)">{row.label}</span>
              {row.before !== STORY_PLAN_GATE_COPY.empty ? (
                <span className="whitespace-pre-wrap text-(--text-muted) line-through">
                  {row.before}
                </span>
              ) : null}
              <span className="whitespace-pre-wrap text-(--text-primary)">{row.after}</span>
            </div>
          ))}
        </div>
      ) : null}
      {view.storyQuestions.map((q) => (
        <StoryPlanQuestion key={q.id} question={q} review={review} />
      ))}
    </div>
  )
}
