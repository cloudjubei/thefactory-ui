import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { STORY_PLAN_REVIEW_COPY, type StoryPlanReviewQuestion } from '../../../../headless'
import { storyPlanReviewOf } from '../../../../headless/utils/storyPlanReview.fixture'
import StoryPlanQuestion from './StoryPlanQuestion'

afterEach(cleanup)

const QUESTION: StoryPlanReviewQuestion = {
  id: 'q1',
  question: 'Which checks get the retry?',
  answered: false,
  options: [
    {
      text: 'Only flaky ones',
      effect: 'A flaky check gets one more try.',
      recommended: true,
      picked: true,
    },
    { text: 'Every check', recommended: false, picked: false },
  ],
  sending: false,
}

describe('StoryPlanQuestion', () => {
  it('asks with each ready answer as a row: radio, label, Recommended, what it does', () => {
    render(<StoryPlanQuestion question={QUESTION} review={storyPlanReviewOf()} />)
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.asks)).toBeTruthy()
    expect(screen.queryByText(STORY_PLAN_REVIEW_COPY.answered)).toBeNull()
    const rows = screen.getAllByRole('radio')
    expect(rows.map((r) => r.getAttribute('aria-checked'))).toEqual(['true', 'false'])
    expect(rows[0]?.textContent).toContain(STORY_PLAN_REVIEW_COPY.recommended)
    expect(rows[0]?.textContent).toContain('A flaky check gets one more try.')
    expect(rows[1]?.textContent).not.toContain(STORY_PLAN_REVIEW_COPY.recommended)
  })

  it('sends a pick, and holds the picked row while it saves', () => {
    const answer = vi.fn()
    const { rerender } = render(
      <StoryPlanQuestion question={QUESTION} review={storyPlanReviewOf(undefined, { answer })} />,
    )
    fireEvent.click(screen.getByRole('radio', { name: /Every check/ }))
    expect(answer).toHaveBeenCalledWith('q1', 'Every check')
    const sending: StoryPlanReviewQuestion = {
      ...QUESTION,
      answered: true,
      sending: true,
      options: QUESTION.options.map((o) => ({ ...o, picked: o.text === 'Every check' })),
    }
    rerender(<StoryPlanQuestion question={sending} review={storyPlanReviewOf()} />)
    expect((screen.getByRole('radio', { name: /Every check/ }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    expect((screen.getByRole('radio', { name: /Only flaky/ }) as HTMLButtonElement).disabled).toBe(
      false,
    )
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.answered)).toBeTruthy()
  })

  it('opens a field for the person’s own words, and sends them', () => {
    const answer = vi.fn()
    const setOwnOpen = vi.fn()
    const { rerender } = render(
      <StoryPlanQuestion
        question={QUESTION}
        review={storyPlanReviewOf(undefined, { setOwnOpen })}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: STORY_PLAN_REVIEW_COPY.ownWords }))
    expect(setOwnOpen).toHaveBeenCalledWith('q1', true)
    rerender(
      <StoryPlanQuestion
        question={QUESTION}
        review={storyPlanReviewOf(undefined, { answer, setOwnOpen, isOwnOpen: () => true })}
      />,
    )
    const send = screen.getByRole('button', {
      name: STORY_PLAN_REVIEW_COPY.ownSend,
    }) as HTMLButtonElement
    expect(send.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText(STORY_PLAN_REVIEW_COPY.ownPlaceholder), {
      target: { value: ' Only on main ' },
    })
    fireEvent.click(send)
    expect(answer).toHaveBeenCalledWith('q1', 'Only on main')
    expect(setOwnOpen).toHaveBeenLastCalledWith('q1', false)
  })

  it('puts the own-words field away', () => {
    const setOwnOpen = vi.fn()
    render(
      <StoryPlanQuestion
        question={QUESTION}
        review={storyPlanReviewOf(undefined, { setOwnOpen, isOwnOpen: () => true })}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: STORY_PLAN_REVIEW_COPY.ownCancel }))
    expect(setOwnOpen).toHaveBeenCalledWith('q1', false)
  })

  it('shows the person’s own words as the picked row', () => {
    const own: StoryPlanReviewQuestion = {
      ...QUESTION,
      answered: true,
      own: 'Only on main',
      options: QUESTION.options.map((o) => ({ ...o, picked: false })),
    }
    render(<StoryPlanQuestion question={own} review={storyPlanReviewOf()} />)
    const row = screen.getByRole('radio', { name: /Only on main/ })
    expect(row.getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.answered)).toBeTruthy()
  })

  it('asks for the person’s words at once when the planner gave no ready answer', () => {
    const answer = vi.fn()
    render(
      <StoryPlanQuestion
        question={{ ...QUESTION, options: [] }}
        review={storyPlanReviewOf(undefined, { answer })}
      />,
    )
    expect(screen.queryByRole('radiogroup')).toBeNull()
    expect(screen.queryByRole('button', { name: STORY_PLAN_REVIEW_COPY.ownCancel })).toBeNull()
    fireEvent.change(screen.getByLabelText(STORY_PLAN_REVIEW_COPY.ownPlaceholder), {
      target: { value: 'Next week' },
    })
    fireEvent.click(screen.getByRole('button', { name: STORY_PLAN_REVIEW_COPY.ownSend }))
    expect(answer).toHaveBeenCalledWith('q1', 'Next week')
  })

  it('is outlined while a jump lands on it', () => {
    const { container } = render(
      <StoryPlanQuestion
        question={QUESTION}
        review={storyPlanReviewOf(undefined, { flash: { target: 'question:q1', key: 1 } })}
      />,
    )
    const block = container.firstElementChild as HTMLElement
    expect(block.getAttribute('data-story-plan-target')).toBe('question:q1')
    expect(block.style.outline).toContain('2px solid')
  })
})
