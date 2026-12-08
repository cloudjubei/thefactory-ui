import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { storyPlanReviewOf } from '../../../../headless/utils/storyPlanReview.fixture'
import StoryPlanFeatureMark from './StoryPlanFeatureMark'

afterEach(cleanup)

describe('StoryPlanFeatureMark', () => {
  it.each([
    ['retry', 'New feature', 'review'],
    ['tests', 'Changed', 'on_hold'],
    ['watcher', 'Dropped', 'stuck'],
  ])('marks %s %s in the %s tone', (featureId, label, tone) => {
    render(<StoryPlanFeatureMark review={storyPlanReviewOf()} featureId={featureId} />)
    expect(screen.getByText(label).style.color).toBe(`var(--status-${tone}-soft-fg)`)
  })

  it('marks nothing on a feature the plan leaves alone, or with no plan waiting', () => {
    const { container, rerender } = render(
      <StoryPlanFeatureMark review={storyPlanReviewOf()} featureId="docs" />,
    )
    expect(container.innerHTML).toBe('')
    rerender(<StoryPlanFeatureMark review={{ view: undefined }} featureId="tests" />)
    expect(container.innerHTML).toBe('')
  })
})
