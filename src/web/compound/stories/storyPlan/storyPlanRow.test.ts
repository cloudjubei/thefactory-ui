import { describe, expect, it } from 'vitest'

import { storyPlanReviewOf } from '../../../../headless/utils/storyPlanReview.fixture'
import {
  storyPlanReviewFeature,
  storyPlanRowProps,
  storyPlanTargetProps,
  storyPlanTitleStyle,
  storyPlanToneColor,
} from './storyPlanRow'

describe('storyPlanRow', () => {
  it('colours a tone, muted grey for muted', () => {
    expect(storyPlanToneColor('on_hold')).toBe('var(--status-on_hold-soft-fg)')
    expect(storyPlanToneColor('muted')).toBe('var(--text-muted)')
  })

  it('names a jump target, outlining it only while jumped to', () => {
    expect(storyPlanTargetProps(undefined, 'overview')).toEqual({
      'data-story-plan-target': 'overview',
    })
    expect(storyPlanTargetProps({ target: 'overview', key: 1 }, 'overview').style?.outline).toBe(
      '2px solid var(--accent-primary)',
    )
    expect(storyPlanTargetProps({ target: 'feature:x', key: 1 }, 'overview')).not.toHaveProperty(
      'style',
    )
  })

  it('gives a story feature’s row its target', () => {
    expect(storyPlanRowProps({ flash: undefined }, 'tests')).toEqual({
      'data-story-plan-target': 'feature:tests',
    })
  })

  it('strikes through only a dropped feature’s title', () => {
    const review = storyPlanReviewOf()
    expect(storyPlanTitleStyle(review, 'watcher')).toEqual({
      textDecoration: 'line-through',
      color: 'var(--text-muted)',
    })
    expect(storyPlanTitleStyle(review, 'tests')).toBeUndefined()
    expect(storyPlanTitleStyle({ view: undefined }, 'watcher')).toBeUndefined()
  })

  it('finds a reviewed feature among the story’s and the new ones', () => {
    const review = storyPlanReviewOf()
    expect(storyPlanReviewFeature(review, 'tests')?.mark).toBe('changed')
    expect(storyPlanReviewFeature(review, 'retry')?.mark).toBe('new')
    expect(storyPlanReviewFeature(review, 'docs')).toBeUndefined()
  })
})
