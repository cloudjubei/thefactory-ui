import { cleanup, render, screen } from '@testing-library/react'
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
import { nativeLayouts } from '../../supervisor/nativeTestMocks'
import { storyPlanReviewOf } from '../../../../headless/utils/storyPlanReview.fixture'
import StoryPlanNewFeatureRow from './StoryPlanNewFeatureRow'

afterEach(() => {
  cleanup()
  nativeLayouts.clear()
})

describe('native StoryPlanNewFeatureRow', () => {
  it('shows a new feature numbered on, marked New feature, with its questions', () => {
    const review = storyPlanReviewOf()
    const feature = review.view!.newFeatures[0]!
    render(<StoryPlanNewFeatureRow review={review} feature={feature} />)
    expect(screen.getByText(String(feature.index))).toBeTruthy()
    expect(screen.getByText(STORY_PLAN_REVIEW_COPY.newStatus)).toBeTruthy()
    expect(screen.getByText('New feature')).toBeTruthy()
    expect(screen.getByText('One retry before it fails.')).toBeTruthy()
    expect(screen.getByText('Which checks get the retry?')).toBeTruthy()
  })

  it('says where it laid out, so a jump to it can scroll there', () => {
    nativeLayouts.set('feature:retry', 72)
    const onTopAt = vi.fn()
    const review = storyPlanReviewOf()
    render(
      <StoryPlanNewFeatureRow
        review={review}
        feature={review.view!.newFeatures[0]!}
        onTopAt={onTopAt}
      />,
    )
    expect(onTopAt).toHaveBeenCalledWith(72)
  })

  it('has no description line without one', () => {
    const review = storyPlanReviewOf()
    render(
      <StoryPlanNewFeatureRow
        review={review}
        feature={{ ...review.view!.newFeatures[0]!, description: '' }}
      />,
    )
    expect(screen.queryByText('One retry before it fails.')).toBeNull()
  })
})
