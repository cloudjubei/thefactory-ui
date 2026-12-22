import {
  storyPlanFeatureTarget,
  type StoryPlanReview,
  type StoryPlanReviewFeature,
  type StoryPlanReviewFlash,
  type StoryPlanReviewTarget,
  type StoryPlanReviewTone,
} from '../../../../headless'
import type { NativeSemanticTheme, NativeStatusTokens } from '../../../../tokens/native'
import type { StoryPlanRingStyle, StoryPlanStruckStyle } from './storyPlanRowTypes'

/** The text colour of a plan count or line in its tone. */
export function storyPlanToneColor(
  tone: StoryPlanReviewTone,
  theme: NativeSemanticTheme,
  status: NativeStatusTokens,
): string {
  return tone === 'muted' ? theme.text.muted : status[tone].softFg
}

/** The ring a place a plan jump lands on wears while jumped to; none otherwise. */
export function storyPlanFlashStyle(
  flash: StoryPlanReviewFlash | undefined,
  target: StoryPlanReviewTarget,
  theme: NativeSemanticTheme,
): StoryPlanRingStyle | undefined {
  return flash?.target === target
    ? { borderWidth: 2, borderColor: theme.accent.primary, borderRadius: 6 }
    : undefined
}

/** A story feature's row while its plan waits: ringed while a jump lands on it. */
export function storyPlanRowStyle(
  review: Pick<StoryPlanReview, 'flash'>,
  featureId: string,
  theme: NativeSemanticTheme,
): StoryPlanRingStyle | undefined {
  return storyPlanFlashStyle(review.flash, storyPlanFeatureTarget(featureId), theme)
}

/** A feature's title while its plan waits: struck through when the plan drops it. */
export function storyPlanTitleStyle(
  review: Pick<StoryPlanReview, 'view'>,
  featureId: string,
  theme: NativeSemanticTheme,
): StoryPlanStruckStyle | undefined {
  const feature = storyPlanReviewFeature(review, featureId)
  return feature?.mark === 'dropped' || feature?.built?.dropping
    ? { textDecorationLine: 'line-through', color: theme.text.muted }
    : undefined
}

/** A feature the waiting plan marks, asks about or adds, by id. */
export function storyPlanReviewFeature(
  review: Pick<StoryPlanReview, 'view'>,
  featureId: string,
): StoryPlanReviewFeature | undefined {
  return (
    review.view?.features[featureId] ?? review.view?.newFeatures.find((f) => f.id === featureId)
  )
}
