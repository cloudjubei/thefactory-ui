import {
  STORY_PLAN_REVIEW_COPY,
  storyPlanFeatureTarget,
  type StoryPlanReview,
  type StoryPlanReviewNewFeature,
} from '../../../../headless'
import ToneBadge from '../../chips/ToneBadge'
import StoryPlanFeatureMark from './StoryPlanFeatureMark'
import StoryPlanFeatureReview from './StoryPlanFeatureReview'
import { storyPlanTargetProps, storyPlanTitleStyle } from './storyPlanRow'

export type StoryPlanNewFeatureRowProps = {
  review: StoryPlanReview
  feature: StoryPlanReviewNewFeature
}

/**
 * A feature the waiting plan adds, in place after the story's own: the
 * feature row's recipe on the plan's soft new-tone ground, marked New feature,
 * with the planner's questions about it. Native peer: `native/compound/stories/storyPlan/StoryPlanNewFeatureRow`.
 */
export default function StoryPlanNewFeatureRow({ review, feature }: StoryPlanNewFeatureRowProps) {
  const target = storyPlanTargetProps(review.flash, storyPlanFeatureTarget(feature.id))
  return (
    <div
      {...target}
      className="feature-row"
      style={{ background: 'var(--status-review-soft-bg)', ...target.style }}
    >
      <div className="col col-id">
        <span className="id-chip">{feature.index}</span>
        <ToneBadge tone="review">{STORY_PLAN_REVIEW_COPY.newStatus}</ToneBadge>
      </div>
      <div className="col col-title">
        <span className="title-text" style={storyPlanTitleStyle(review, feature.id)}>
          {feature.title}
        </span>
        <StoryPlanFeatureMark review={review} featureId={feature.id} />
      </div>
      {feature.description ? (
        <div className="col col-description" title={feature.description}>
          {feature.description}
        </div>
      ) : null}
      <StoryPlanFeatureReview review={review} featureId={feature.id} />
    </div>
  )
}
