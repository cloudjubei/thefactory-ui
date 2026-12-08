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

import { storyPlanReviewOf } from '../../../../headless/utils/storyPlanReview.fixture'
import StoryPlanFeatureMark from './StoryPlanFeatureMark'

afterEach(cleanup)

describe('native StoryPlanFeatureMark', () => {
  it.each([
    ['retry', 'New feature'],
    ['tests', 'Changed'],
    ['watcher', 'Dropped'],
  ])('marks %s %s', (featureId, label) => {
    render(<StoryPlanFeatureMark review={storyPlanReviewOf()} featureId={featureId} />)
    expect(screen.getByText(label)).toBeTruthy()
  })

  it('marks nothing the plan leaves alone', () => {
    const { container } = render(
      <StoryPlanFeatureMark review={storyPlanReviewOf()} featureId="docs" />,
    )
    expect(container.innerHTML).toBe('')
  })
})
