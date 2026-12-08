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

import StoryPlanHiddenNote from './StoryPlanHiddenNote'

afterEach(cleanup)

describe('native StoryPlanHiddenNote', () => {
  it('shows every feature on a press, and is nothing while all show', () => {
    const setOnly = vi.fn()
    const { container, rerender } = render(
      <StoryPlanHiddenNote
        review={{ hiddenLine: '58 unchanged features hidden · show all', setOnly }}
      />,
    )
    fireEvent.click(screen.getByText('58 unchanged features hidden · show all'))
    expect(setOnly).toHaveBeenCalledWith(false)
    rerender(<StoryPlanHiddenNote review={{ setOnly }} />)
    expect(container.innerHTML).toBe('')
  })
})
