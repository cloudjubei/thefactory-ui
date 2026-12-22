import { describe, expect, it } from 'vitest'

import {
  STORY_PLAN_REVIEW_READING,
  storyPlanReviewOf,
} from '../../../../headless/utils/storyPlanReview.fixture'
import { nativeLightStatus, nativeLightTheme } from '../../../../tokens/native'
import {
  storyPlanFlashStyle,
  storyPlanReviewFeature,
  storyPlanRowStyle,
  storyPlanTitleStyle,
  storyPlanToneColor,
} from './storyPlanRow'

describe('native storyPlanRow', () => {
  it('colours a tone, muted grey for muted', () => {
    expect(storyPlanToneColor('stuck', nativeLightTheme, nativeLightStatus)).toBe(
      nativeLightStatus.stuck.softFg,
    )
    expect(storyPlanToneColor('muted', nativeLightTheme, nativeLightStatus)).toBe(
      nativeLightTheme.text.muted,
    )
  })

  it('rings only what a jump lands on', () => {
    expect(
      storyPlanFlashStyle({ target: 'overview', key: 1 }, 'overview', nativeLightTheme),
    ).toEqual({
      borderWidth: 2,
      borderColor: nativeLightTheme.accent.primary,
      borderRadius: 6,
    })
    expect(storyPlanFlashStyle(undefined, 'overview', nativeLightTheme)).toBeUndefined()
    expect(
      storyPlanRowStyle({ flash: { target: 'feature:tests', key: 1 } }, 'tests', nativeLightTheme),
    ).toBeDefined()
    expect(storyPlanRowStyle({ flash: undefined }, 'tests', nativeLightTheme)).toBeUndefined()
  })

  it('strikes through a dropped feature’s title only', () => {
    const review = storyPlanReviewOf()
    expect(storyPlanTitleStyle(review, 'watcher', nativeLightTheme)).toEqual({
      textDecorationLine: 'line-through',
      color: nativeLightTheme.text.muted,
    })
    expect(storyPlanTitleStyle(review, 'tests', nativeLightTheme)).toBeUndefined()
  })

  it('strikes through a feature found built while it is set to drop, not once kept', () => {
    const at = '2026-12-22T00:00:00.000Z'
    const reading = (keep: boolean) => ({
      ...STORY_PLAN_REVIEW_READING,
      view: {
        ...STORY_PLAN_REVIEW_READING.view,
        built: [
          { featureId: 'retry', evidence: 'On dev.', at, ...(keep ? { keep: true as const } : {}) },
        ],
      },
    })
    expect(
      storyPlanTitleStyle(storyPlanReviewOf(reading(false)), 'retry', nativeLightTheme),
    ).toEqual({ textDecorationLine: 'line-through', color: nativeLightTheme.text.muted })
    expect(
      storyPlanTitleStyle(storyPlanReviewOf(reading(true)), 'retry', nativeLightTheme),
    ).toBeUndefined()
  })

  it('finds a reviewed feature among the story’s and the new ones', () => {
    const review = storyPlanReviewOf()
    expect(storyPlanReviewFeature(review, 'retry')?.mark).toBe('new')
    expect(storyPlanReviewFeature(review, 'docs')).toBeUndefined()
  })
})
