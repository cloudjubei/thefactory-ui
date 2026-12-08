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
import StoryPlanOverviewReview from './StoryPlanOverviewReview'

afterEach(cleanup)

describe('native StoryPlanOverviewReview', () => {
  it('asks the story-wide questions, and shows the spec change once opened', () => {
    const { rerender } = render(<StoryPlanOverviewReview review={storyPlanReviewOf()} />)
    expect(screen.getByText('Ship this week?')).toBeTruthy()
    expect(screen.queryByText('Fix the failing tests first.')).toBeNull()
    rerender(
      <StoryPlanOverviewReview review={storyPlanReviewOf(undefined, { overviewOpen: true })} />,
    )
    expect(screen.getByText('Fix the failing tests first.')).toBeTruthy()
    expect(screen.queryByText('—')).toBeNull()
  })

  it('strikes through what a field was', () => {
    const base = storyPlanReviewOf(undefined, { overviewOpen: true })
    const spec = [
      { field: 'description' as const, label: 'Spec', before: 'Old spec', after: 'New spec' },
    ]
    render(
      <StoryPlanOverviewReview
        review={{ ...base, view: { ...base.view!, overview: { markLabel: 'Spec changed', spec } } }}
      />,
    )
    expect(screen.getByText('Old spec')).toBeTruthy()
    expect(screen.getByText('New spec')).toBeTruthy()
  })

  it('is nothing with nothing to show', () => {
    const base = storyPlanReviewOf()
    const { container } = render(
      <StoryPlanOverviewReview review={{ ...base, view: { ...base.view!, storyQuestions: [] } }} />,
    )
    expect(container.innerHTML).toBe('')
  })
})
