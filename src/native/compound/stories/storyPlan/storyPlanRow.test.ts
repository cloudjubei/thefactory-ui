import { describe, expect, it } from 'vitest'

import { storyPlanReviewOf } from '../../../../headless/utils/storyPlanReview.fixture'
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

  it('finds a reviewed feature among the story’s and the new ones', () => {
    const review = storyPlanReviewOf()
    expect(storyPlanReviewFeature(review, 'retry')?.mark).toBe('new')
    expect(storyPlanReviewFeature(review, 'docs')).toBeUndefined()
  })
})
