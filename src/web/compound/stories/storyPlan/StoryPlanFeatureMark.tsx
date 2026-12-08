import type { StoryPlanReview } from '../../../../headless'
import ToneBadge from '../../chips/ToneBadge'
import { storyPlanReviewFeature } from './storyPlanRow'

export type StoryPlanFeatureMarkProps = {
  review: Pick<StoryPlanReview, 'view'>
  featureId: string
}

/**
 * Beside a feature's title while its story's plan waits: New feature, Changed
 * or Dropped, in the plan's tones. Nothing on a feature the plan leaves alone.
 * Native peer: `native/compound/stories/storyPlan/StoryPlanFeatureMark`.
 */
export default function StoryPlanFeatureMark({ review, featureId }: StoryPlanFeatureMarkProps) {
  const feature = storyPlanReviewFeature(review, featureId)
  if (!feature?.markLabel || feature.tone === 'muted') return null
  return <ToneBadge tone={feature.tone}>{feature.markLabel}</ToneBadge>
}
