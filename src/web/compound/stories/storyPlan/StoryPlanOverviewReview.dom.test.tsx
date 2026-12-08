import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { storyPlanReviewOf } from '../../../../headless/utils/storyPlanReview.fixture'
import StoryPlanOverviewReview from './StoryPlanOverviewReview'

afterEach(cleanup)

describe('StoryPlanOverviewReview', () => {
  it('asks the story-wide questions, the spec change shut until its mark opens it', () => {
    render(<StoryPlanOverviewReview review={storyPlanReviewOf()} />)
    expect(screen.getByText('Ship this week?')).toBeTruthy()
    expect(screen.queryByText('Fix the failing tests first.')).toBeNull()
  })

  it('shows each story field the plan changes once opened, what it was struck through', () => {
    const base = storyPlanReviewOf(undefined, { overviewOpen: true })
    const spec = [
      { field: 'description' as const, label: 'Spec', before: 'Old spec', after: 'New spec' },
      { field: 'plan' as const, label: 'Plan', before: '—', after: 'A plan' },
    ]
    render(
      <StoryPlanOverviewReview
        review={{ ...base, view: { ...base.view!, overview: { markLabel: 'Spec changed', spec } } }}
      />,
    )
    expect(screen.getByText('Old spec').className).toContain('line-through')
    expect(screen.getByText('New spec')).toBeTruthy()
    expect(screen.queryByText('—')).toBeNull()
    expect(screen.getByText('A plan')).toBeTruthy()
  })

  it('is nothing with no story-wide question and nothing opened, or no plan waiting', () => {
    const base = storyPlanReviewOf()
    const { container, rerender } = render(
      <StoryPlanOverviewReview review={{ ...base, view: { ...base.view!, storyQuestions: [] } }} />,
    )
    expect(container.innerHTML).toBe('')
    rerender(<StoryPlanOverviewReview review={{ ...base, view: undefined }} />)
    expect(container.innerHTML).toBe('')
  })
})
