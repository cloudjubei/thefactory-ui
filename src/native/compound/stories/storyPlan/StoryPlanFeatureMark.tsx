import { STORY_PLAN_GATE_COPY, type StoryPlanReview } from '../../../../headless'
import ToneBadge from '../../chips/ToneBadge'
import { storyPlanReviewFeature } from './storyPlanRow'

export type StoryPlanFeatureMarkProps = {
  review: Pick<StoryPlanReview, 'view'>
  featureId: string
}

/** Native peer of the web `StoryPlanFeatureMark`: the plan's mark, then Already built and Dropped on a feature found built. */
export default function StoryPlanFeatureMark({ review, featureId }: StoryPlanFeatureMarkProps) {
  const feature = storyPlanReviewFeature(review, featureId)
  if (!feature) return null
  const tone = feature.markLabel && feature.tone !== 'muted' ? feature.tone : undefined
  const built = feature.built
  if (!tone && !built) return null
  return (
    <>
      {tone ? <ToneBadge tone={tone} label={feature.markLabel} /> : null}
      {built ? <ToneBadge tone="on_hold" label={STORY_PLAN_GATE_COPY.alreadyBuilt} /> : null}
      {built?.dropping && feature.mark !== 'dropped' ? (
        <ToneBadge tone="stuck" label={STORY_PLAN_GATE_COPY.dropped} />
      ) : null}
    </>
  )
}
