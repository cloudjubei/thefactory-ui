import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { storyPlanReviewOf } from '../../../../headless/utils/storyPlanReview.fixture'
import StoryPlanOverviewMark from './StoryPlanOverviewMark'

afterEach(cleanup)

describe('StoryPlanOverviewMark', () => {
  it('says what the plan writes on the story, opening it inside Overview without toggling Overview', () => {
    const toggleOverview = vi.fn()
    const onHeader = vi.fn()
    render(
      <div onClick={onHeader}>
        <StoryPlanOverviewMark review={storyPlanReviewOf(undefined, { toggleOverview })} />
      </div>,
    )
    const mark = screen.getByRole('button', { name: 'Plan written' })
    expect(mark.getAttribute('aria-expanded')).toBe('false')
    expect(mark.getAttribute('data-story-plan-target')).toBe('overview')
    fireEvent.click(mark)
    expect(toggleOverview).toHaveBeenCalled()
    expect(onHeader).not.toHaveBeenCalled()
  })

  it('is outlined while a jump lands on it', () => {
    render(
      <StoryPlanOverviewMark
        review={storyPlanReviewOf(undefined, {
          flash: { target: 'overview', key: 1 },
          overviewOpen: true,
        })}
      />,
    )
    const mark = screen.getByRole('button', { name: 'Plan written' })
    expect(mark.style.outline).toContain('2px solid')
    expect(mark.getAttribute('aria-expanded')).toBe('true')
  })

  it('is nothing when the plan leaves the story’s own fields, or no plan waits', () => {
    const base = storyPlanReviewOf()
    const { overview: _none, ...view } = base.view!
    const { container, rerender } = render(<StoryPlanOverviewMark review={{ ...base, view }} />)
    expect(container.innerHTML).toBe('')
    rerender(<StoryPlanOverviewMark review={{ ...base, view: undefined }} />)
    expect(container.innerHTML).toBe('')
  })
})
