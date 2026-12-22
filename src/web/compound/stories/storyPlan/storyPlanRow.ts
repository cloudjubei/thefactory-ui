import {
  STORY_PLAN_REVIEW_TARGET_ATTR,
  storyPlanFeatureTarget,
  type StoryPlanReview,
  type StoryPlanReviewFeature,
  type StoryPlanReviewFlash,
  type StoryPlanReviewTarget,
  type StoryPlanReviewTone,
} from '../../../../headless'
import type { StoryPlanOutlineStyle, StoryPlanStruckStyle } from './storyPlanRowTypes'

const OUTLINE: StoryPlanOutlineStyle = {
  outline: '2px solid var(--accent-primary)',
  outlineOffset: -2,
  borderRadius: 6,
}

/** The text colour of a plan count or line in its tone. */
export function storyPlanToneColor(tone: StoryPlanReviewTone): string {
  return tone === 'muted' ? 'var(--text-muted)' : `var(--status-${tone}-soft-fg)`
}

/** What a place a plan jump lands on carries: its name, and its outline while jumped to. */
export function storyPlanTargetProps(
  flash: StoryPlanReviewFlash | undefined,
  target: StoryPlanReviewTarget,
): { [STORY_PLAN_REVIEW_TARGET_ATTR]: string; style?: StoryPlanOutlineStyle } {
  return {
    [STORY_PLAN_REVIEW_TARGET_ATTR]: target,
    ...(flash?.target === target ? { style: OUTLINE } : {}),
  }
}

/** What a story feature's row carries while its plan waits: where a jump lands, outlined when it does. */
export function storyPlanRowProps(review: Pick<StoryPlanReview, 'flash'>, featureId: string) {
  return storyPlanTargetProps(review.flash, storyPlanFeatureTarget(featureId))
}

/** A feature's title while its plan waits: struck through when the plan drops it, or drops it as already built. */
export function storyPlanTitleStyle(
  review: Pick<StoryPlanReview, 'view'>,
  featureId: string,
): StoryPlanStruckStyle | undefined {
  const feature = storyPlanReviewFeature(review, featureId)
  return feature?.mark === 'dropped' || feature?.built?.dropping
    ? { textDecoration: 'line-through', color: 'var(--text-muted)' }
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
