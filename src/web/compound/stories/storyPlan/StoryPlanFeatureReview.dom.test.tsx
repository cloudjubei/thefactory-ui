import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { STORY_PLAN_REVIEW_COPY } from '../../../../headless'
import { storyPlanReviewOf } from '../../../../headless/utils/storyPlanReview.fixture'
import StoryPlanFeatureReview from './StoryPlanFeatureReview'

afterEach(cleanup)

describe('StoryPlanFeatureReview', () => {
  it('names what the plan writes on a changed feature, with Show what changes', () => {
    const toggleOpen = vi.fn()
    render(
      <StoryPlanFeatureReview
        review={storyPlanReviewOf(undefined, { toggleOpen })}
        featureId="tests"
      />,
    )
    const line = screen.getByText('Acceptance written')
    expect(line.parentElement?.style.color).toBe('var(--status-on_hold-soft-fg)')
    const show = screen.getByRole('button', { name: STORY_PLAN_REVIEW_COPY.showChanges })
    expect(show.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(show)
    expect(toggleOpen).toHaveBeenCalledWith('tests')
    expect(screen.queryByText('Main passes twice in a row.')).toBeNull()
  })

  it('opens each field before and after', () => {
    render(
      <StoryPlanFeatureReview
        review={storyPlanReviewOf(undefined, { isOpen: (id) => id === 'tests' })}
        featureId="tests"
      />,
    )
    expect(screen.getByRole('button', { name: STORY_PLAN_REVIEW_COPY.hideChanges })).toBeTruthy()
    expect(screen.getByText('Acceptance')).toBeTruthy()
    expect(screen.getByText('Main passes twice in a row.')).toBeTruthy()
  })

  it('asks the planner’s questions about a new feature', () => {
    render(<StoryPlanFeatureReview review={storyPlanReviewOf()} featureId="retry" />)
    expect(screen.getByText('Which checks get the retry?')).toBeTruthy()
    expect(screen.queryByRole('button', { name: STORY_PLAN_REVIEW_COPY.showChanges })).toBeNull()
  })

  it('keeps its presses from opening the row it sits in', () => {
    const onRow = vi.fn()
    render(
      <div onClick={onRow} onKeyDown={onRow} onPointerDown={onRow}>
        <StoryPlanFeatureReview review={storyPlanReviewOf()} featureId="tests" />
      </div>,
    )
    const show = screen.getByRole('button', { name: STORY_PLAN_REVIEW_COPY.showChanges })
    fireEvent.click(show)
    fireEvent.keyDown(show, { key: 'Enter' })
    fireEvent.pointerDown(show)
    expect(onRow).not.toHaveBeenCalled()
    expect(show.closest('.no-drag')).toBeTruthy()
  })

  it('is nothing on a feature the plan drops without a question, leaves alone, or with no plan waiting', () => {
    const { container, rerender } = render(
      <StoryPlanFeatureReview review={storyPlanReviewOf()} featureId="watcher" />,
    )
    expect(container.innerHTML).toBe('')
    rerender(<StoryPlanFeatureReview review={storyPlanReviewOf()} featureId="docs" />)
    expect(container.innerHTML).toBe('')
    rerender(
      <StoryPlanFeatureReview
        review={storyPlanReviewOf(undefined, { view: undefined })}
        featureId="tests"
      />,
    )
    expect(container.innerHTML).toBe('')
  })
})
