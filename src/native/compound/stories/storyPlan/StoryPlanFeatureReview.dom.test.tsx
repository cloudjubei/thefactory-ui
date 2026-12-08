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

import { STORY_PLAN_REVIEW_COPY } from '../../../../headless'
import { storyPlanReviewOf } from '../../../../headless/utils/storyPlanReview.fixture'
import StoryPlanFeatureReview from './StoryPlanFeatureReview'

afterEach(cleanup)

describe('native StoryPlanFeatureReview', () => {
  it('names what the plan writes, and Show what changes opens each field', () => {
    const toggleOpen = vi.fn()
    const { rerender } = render(
      <StoryPlanFeatureReview
        review={storyPlanReviewOf(undefined, { toggleOpen })}
        featureId="tests"
      />,
    )
    expect(screen.getByText('Acceptance written')).toBeTruthy()
    fireEvent.click(screen.getByText(STORY_PLAN_REVIEW_COPY.showChanges))
    expect(toggleOpen).toHaveBeenCalledWith('tests')
    rerender(
      <StoryPlanFeatureReview
        review={storyPlanReviewOf(undefined, { isOpen: () => true })}
        featureId="tests"
      />,
    )
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.hideChanges)).toBeTruthy()
    expect(screen.getByText('Main passes twice in a row.')).toBeTruthy()
  })

  it('asks about a new feature, and is nothing where the plan only drops or leaves a feature', () => {
    const { container, rerender } = render(
      <StoryPlanFeatureReview review={storyPlanReviewOf()} featureId="retry" />,
    )
    expect(screen.getByText('Which checks get the retry?')).toBeTruthy()
    rerender(<StoryPlanFeatureReview review={storyPlanReviewOf()} featureId="watcher" />)
    expect(container.innerHTML).toBe('')
    rerender(<StoryPlanFeatureReview review={storyPlanReviewOf()} featureId="docs" />)
    expect(container.innerHTML).toBe('')
  })
})
