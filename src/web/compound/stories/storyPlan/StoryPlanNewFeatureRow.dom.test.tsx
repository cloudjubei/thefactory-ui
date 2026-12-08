import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { STORY_PLAN_REVIEW_COPY } from '../../../../headless'
import { storyPlanReviewOf } from '../../../../headless/utils/storyPlanReview.fixture'
import StoryPlanNewFeatureRow from './StoryPlanNewFeatureRow'

afterEach(cleanup)

const review = storyPlanReviewOf()
const RETRY = review.view!.newFeatures[0]!

describe('StoryPlanNewFeatureRow', () => {
  it('shows a new feature in place on the soft new-tone ground, numbered on, marked New feature', () => {
    const { container } = render(<StoryPlanNewFeatureRow review={review} feature={RETRY} />)
    const row = container.firstElementChild as HTMLElement
    expect(row.className).toContain('feature-row')
    expect(row.style.background).toBe('var(--status-review-soft-bg)')
    expect(row.getAttribute('data-story-plan-target')).toBe('feature:retry')
    expect(screen.getByText(String(RETRY.index))).toBeTruthy()
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.newStatus)).toBeTruthy()
    expect(screen.getByText('Retry a flaky check once')).toBeTruthy()
    expect(screen.getByText('New feature')).toBeTruthy()
    expect(screen.getByText('One retry before it fails.')).toBeTruthy()
    expect(screen.getByText('Which checks get the retry?')).toBeTruthy()
  })

  it('is outlined while a jump lands on it, and has no description line without one', () => {
    const { container } = render(
      <StoryPlanNewFeatureRow
        review={storyPlanReviewOf(undefined, { flash: { target: 'feature:retry', key: 2 } })}
        feature={{ ...RETRY, description: '' }}
      />,
    )
    const row = container.firstElementChild as HTMLElement
    expect(row.style.outline).toContain('2px solid')
    expect(container.querySelector('.col-description')).toBeNull()
  })
})
