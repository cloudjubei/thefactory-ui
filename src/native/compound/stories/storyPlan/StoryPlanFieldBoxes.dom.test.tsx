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

import { planGateFieldView } from '../../../../headless'
import StoryPlanFieldBoxes from './StoryPlanFieldBoxes'

afterEach(cleanup)

describe('native StoryPlanFieldBoxes', () => {
  it('boxes each field with what it was and what it is now', () => {
    render(
      <StoryPlanFieldBoxes
        fields={[
          planGateFieldView({
            field: 'acceptance',
            before: 'Old acceptance',
            after: 'Passes twice.',
          }),
        ]}
      />,
    )
    expect(screen.getByText('Acceptance')).toBeTruthy()
    expect(screen.getByText('Old acceptance')).toBeTruthy()
    expect(screen.getByText('Passes twice.')).toBeTruthy()
  })
})
