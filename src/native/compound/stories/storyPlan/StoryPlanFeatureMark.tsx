import type { StoryPlanReview } from '../../../../headless'
import ToneBadge from '../../chips/ToneBadge'
import { storyPlanReviewFeature } from './storyPlanRow'

export type StoryPlanFeatureMarkProps = {
  review: Pick<StoryPlanReview, 'view'>
  featureId: string
}

/** Native peer of the web `StoryPlanFeatureMark`. */
export default function StoryPlanFeatureMark({ review, featureId }: StoryPlanFeatureMarkProps) {
  const feature = storyPlanReviewFeature(review, featureId)
  if (!feature?.markLabel || feature.tone === 'muted') return null
  return <ToneBadge tone={feature.tone} label={feature.markLabel} />
}
