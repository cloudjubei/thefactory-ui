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

import { storyPlanReviewOf } from '../../../../headless/utils/storyPlanReview.fixture'
import StoryPlanOverviewMark from './StoryPlanOverviewMark'

afterEach(cleanup)

describe('native StoryPlanOverviewMark', () => {
  it('says what the plan writes on the story and opens it', () => {
    const toggleOverview = vi.fn()
    render(<StoryPlanOverviewMark review={storyPlanReviewOf(undefined, { toggleOverview })} />)
    const mark = screen.getByRole('button', { name: 'Plan written' })
    expect(mark.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(mark)
    expect(toggleOverview).toHaveBeenCalled()
  })

  it('is nothing when the plan leaves the story’s own fields', () => {
    const base = storyPlanReviewOf()
    const { overview: _none, ...view } = base.view!
    const { container } = render(<StoryPlanOverviewMark review={{ ...base, view }} />)
    expect(container.innerHTML).toBe('')
  })
})
