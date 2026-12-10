import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import LaunchSupervisorHint from '../chat/LaunchSupervisorHint'
import { RunSupervisorSwitch } from './RunSupervisorSwitch'

afterEach(cleanup)

describe('RunSupervisorSwitch', () => {
  it('shows the supervisor on and switches it off', () => {
    const onSwitch = vi.fn()
    render(<RunSupervisorSwitch on onSwitch={onSwitch} />)
    const sw = screen.getByRole('switch', { name: 'Supervisor on' })
    expect(sw.getAttribute('aria-checked')).toBe('true')
    expect(sw.getAttribute('title')).toBe('On: the supervisor handles this run’s stops')
    fireEvent.click(sw)
    expect(onSwitch).toHaveBeenCalledWith(false)
  })

  it('shows it off and switches it back on', () => {
    const onSwitch = vi.fn()
    render(<RunSupervisorSwitch on={false} onSwitch={onSwitch} />)
    const sw = screen.getByRole('switch', { name: 'Supervisor off' })
    expect(sw.getAttribute('title')).toBe('Off: the supervisor leaves this run to you')
    fireEvent.click(sw)
    expect(onSwitch).toHaveBeenCalledWith(true)
  })

  it('only shows it where it cannot be switched, or while busy', () => {
    const onSwitch = vi.fn()
    const { rerender } = render(<RunSupervisorSwitch on={false} />)
    expect((screen.getByRole('switch') as HTMLButtonElement).disabled).toBe(true)
    rerender(<RunSupervisorSwitch on onSwitch={onSwitch} disabled />)
    fireEvent.click(screen.getByRole('switch'))
    expect(onSwitch).not.toHaveBeenCalled()
  })
})

describe('LaunchSupervisorHint', () => {
  it('says the run is yours only while the switch is off', () => {
    const { rerender } = render(<LaunchSupervisorHint on={false} />)
    expect(screen.getByText('Off: the supervisor leaves this run to you')).toBeTruthy()
    rerender(<LaunchSupervisorHint on />)
    expect(screen.queryByTestId('launch-supervisor-hint')).toBeNull()
  })
})
