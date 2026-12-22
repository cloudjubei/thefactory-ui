import { STORY_PLAN_GATE_COPY, type StoryPlanReview } from '../../../../headless'
import ToneBadge from '../../chips/ToneBadge'
import { storyPlanReviewFeature } from './storyPlanRow'

export type StoryPlanFeatureMarkProps = {
  review: Pick<StoryPlanReview, 'view'>
  featureId: string
}

/**
 * Beside a feature's title while its story's plan waits: New feature, Changed
 * or Dropped, in the plan's tones; and Already built on a feature found built,
 * with Dropped while it is set to drop. Nothing on a feature the plan leaves
 * alone. Native peer: `native/compound/stories/storyPlan/StoryPlanFeatureMark`.
 */
export default function StoryPlanFeatureMark({ review, featureId }: StoryPlanFeatureMarkProps) {
  const feature = storyPlanReviewFeature(review, featureId)
  if (!feature) return null
  const tone = feature.markLabel && feature.tone !== 'muted' ? feature.tone : undefined
  const built = feature.built
  if (!tone && !built) return null
  return (
    <>
      {tone ? <ToneBadge tone={tone}>{feature.markLabel}</ToneBadge> : null}
      {built ? <ToneBadge tone="on_hold">{STORY_PLAN_GATE_COPY.alreadyBuilt}</ToneBadge> : null}
      {built?.dropping && feature.mark !== 'dropped' ? (
        <ToneBadge tone="stuck">{STORY_PLAN_GATE_COPY.dropped}</ToneBadge>
      ) : null}
    </>
  )
}
