import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', async () => (await import('./nativeTestMocks')).reactNativeMock)
vi.mock('../../icons', async () => (await import('./nativeTestIcons')).nativeIconsMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})

import {
  fakeSupervisor,
  fakeWorkQueue,
} from '../../../headless/utils/testUtils/supervisorQueueFakes'
import SupervisorButton from './SupervisorButton'

afterEach(cleanup)

describe('SupervisorButton (native)', () => {
  it('on: the dot on, the slots in use and the asks waiting; toggles its sheet', () => {
    const onToggle = vi.fn()
    render(
      <SupervisorButton
        supervisor={fakeSupervisor(() => vi.fn(), true)}
        queue={fakeWorkQueue(() => vi.fn())}
        open={false}
        onToggle={onToggle}
      />,
    )
    const button = screen.getByRole('button', { name: 'Supervisor, on, 1 ask' })
    expect(button.textContent).toBe('Supervisor7/101')
    expect(screen.getByTestId('supervisor-dot-on')).toBeTruthy()
    expect(button.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(button)
    expect(onToggle).toHaveBeenCalled()
  })

  it('off: the dot off and Off; expanded while open; no bubble without asks', () => {
    const supervisor = fakeSupervisor(() => vi.fn(), false)
    render(
      <SupervisorButton
        supervisor={{ view: { ...supervisor.view!, asks: [] } }}
        queue={fakeWorkQueue(() => vi.fn())}
        open
        onToggle={vi.fn()}
      />,
    )
    const button = screen.getByRole('button', { name: 'Supervisor, off' })
    expect(button.textContent).toBe('SupervisorOff')
    expect(screen.getByTestId('supervisor-dot-off')).toBeTruthy()
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(button.getAttribute('aria-selected')).toBe('true')
  })

  it('shows no slots before anything is read', () => {
    render(
      <SupervisorButton
        supervisor={{ view: undefined }}
        queue={{ view: undefined }}
        open={false}
        onToggle={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: 'Supervisor, off' }).textContent).toBe('Supervisor')
  })
})
