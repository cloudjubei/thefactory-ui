import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock(
  'react-native',
  async () => (await import('../../supervisor/nativeTestMocks')).reactNativeMock,
)
vi.mock('../../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../../primitives/Button', async () => ({
  Button: (await import('./nativeStoryPlanMocks')).nativePrimitivesMock.Button,
}))
vi.mock('../../../primitives/Textarea', async () => ({
  Textarea: (await import('./nativeStoryPlanMocks')).nativePrimitivesMock.Textarea,
}))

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

describe('native StoryPlanQuestion', () => {
  it('asks with each ready answer as a row, the recommended one picked, with what it does', () => {
    render(<StoryPlanQuestion question={QUESTION} review={storyPlanReviewOf()} />)
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.asks)).toBeTruthy()
    const rows = screen.getAllByRole('radio')
    expect(rows.map((r) => r.getAttribute('aria-checked'))).toEqual(['true', 'false'])
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.recommended)).toBeTruthy()
    expect(screen.getByText('A flaky check gets one more try.')).toBeTruthy()
    expect(screen.queryByText(STORY_PLAN_REVIEW_COPY.answered)).toBeNull()
  })

  it('sends a pick, holding the picked row while it saves', () => {
    const answer = vi.fn()
    const { rerender } = render(
      <StoryPlanQuestion question={QUESTION} review={storyPlanReviewOf(undefined, { answer })} />,
    )
    fireEvent.click(screen.getByRole('radio', { name: 'Every check' }))
    expect(answer).toHaveBeenCalledWith('q1', 'Every check')
    rerender(
      <StoryPlanQuestion
        question={{ ...QUESTION, answered: true, sending: true }}
        review={storyPlanReviewOf()}
      />,
    )
    expect(
      (screen.getByRole('radio', { name: 'Only flaky ones' }) as HTMLButtonElement).disabled,
    ).toBe(true)
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.answered)).toBeTruthy()
  })

  it('takes the person’s own words', () => {
    const answer = vi.fn()
    const setOwnOpen = vi.fn()
    const { rerender } = render(
      <StoryPlanQuestion
        question={QUESTION}
        review={storyPlanReviewOf(undefined, { setOwnOpen })}
      />,
    )
    fireEvent.click(screen.getByText(STORY_PLAN_REVIEW_COPY.ownWords))
    expect(setOwnOpen).toHaveBeenCalledWith('q1', true)
    rerender(
      <StoryPlanQuestion
        question={QUESTION}
        review={storyPlanReviewOf(undefined, { answer, setOwnOpen, isOwnOpen: () => true })}
      />,
    )
    fireEvent.change(screen.getByLabelText(STORY_PLAN_REVIEW_COPY.ownPlaceholder), {
      target: { value: 'Only on main' },
    })
    fireEvent.click(screen.getByText(STORY_PLAN_REVIEW_COPY.ownSend))
    expect(answer).toHaveBeenCalledWith('q1', 'Only on main')
    fireEvent.click(screen.getByText(STORY_PLAN_REVIEW_COPY.ownCancel))
    expect(setOwnOpen).toHaveBeenLastCalledWith('q1', false)
  })

  it('shows own words as the picked row, and asks for words at once with no ready answer', () => {
    const { rerender } = render(
      <StoryPlanQuestion
        question={{ ...QUESTION, answered: true, own: 'Only on main', options: [] }}
        review={storyPlanReviewOf()}
      />,
    )
    expect(screen.getByRole('radio', { name: 'Only on main' }).getAttribute('aria-checked')).toBe(
      'true',
    )
    rerender(
      <StoryPlanQuestion question={{ ...QUESTION, options: [] }} review={storyPlanReviewOf()} />,
    )
    expect(screen.queryAllByRole('radio')).toEqual([])
    expect(screen.getByLabelText(STORY_PLAN_REVIEW_COPY.ownPlaceholder)).toBeTruthy()
    expect(screen.queryByText(STORY_PLAN_REVIEW_COPY.ownCancel)).toBeNull()
  })
})
