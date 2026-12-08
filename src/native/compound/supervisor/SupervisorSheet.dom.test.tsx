import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', async () => (await import('./nativeTestMocks')).reactNativeMock)
vi.mock('../../icons', async () => (await import('./nativeTestIcons')).nativeIconsMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
vi.mock('../../primitives/BottomSheet', () => ({
  default: ({
    isOpen,
    onClose,
    children,
  }: {
    isOpen: boolean
    onClose: () => void
    children: React.ReactNode
  }) =>
    isOpen ? (
      <div role="dialog">
        <button onClick={onClose}>Dismiss</button>
        {children}
      </div>
    ) : null,
}))
vi.mock('./SupervisorDrawer', () => ({
  default: ({ scopeName, onClose }: { scopeName: string; onClose: () => void }) => (
    <button onClick={onClose}>{scopeName}</button>
  ),
}))

import {
  fakeSupervisor,
  fakeWorkQueue,
} from '../../../headless/utils/testUtils/supervisorQueueFakes'
import SupervisorSheet from './SupervisorSheet'

afterEach(cleanup)

describe('SupervisorSheet', () => {
  it('holds the drawer while open, closing from either', () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <SupervisorSheet
        isOpen
        onClose={onClose}
        supervisor={fakeSupervisor(() => vi.fn())}
        queue={fakeWorkQueue(() => vi.fn())}
        scopeName="Overseer group"
      />,
    )
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Overseer group'))
    fireEvent.click(screen.getByText('Dismiss'))
    expect(onClose).toHaveBeenCalledTimes(2)
    rerender(
      <SupervisorSheet
        isOpen={false}
        onClose={onClose}
        supervisor={fakeSupervisor(() => vi.fn())}
        queue={fakeWorkQueue(() => vi.fn())}
        scopeName="Overseer group"
      />,
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
