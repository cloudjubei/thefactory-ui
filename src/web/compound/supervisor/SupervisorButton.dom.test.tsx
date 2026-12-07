import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fakeSupervisor,
  fakeWorkQueue,
} from '../../../headless/utils/testUtils/supervisorQueueFakes'
import SupervisorButton from './SupervisorButton'

afterEach(cleanup)

const queue = () => fakeWorkQueue(() => vi.fn())

describe('SupervisorButton', () => {
  it('on: a green dot, the slots in use and the asks waiting', () => {
    render(
      <SupervisorButton
        supervisor={fakeSupervisor(() => vi.fn(), true)}
        queue={queue()}
        open={false}
        onToggle={vi.fn()}
      />,
    )
    const button = screen.getByRole('button', { name: 'Supervisor, on, 1 ask' })
    expect(button.textContent).toBe('Supervisor7/101')
    expect(button.querySelector('[data-on]')?.getAttribute('data-on')).toBe('true')
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(button.getAttribute('aria-pressed')).toBe('false')
  })

  it('off: a grey dot and Off in place of the slots', () => {
    render(
      <SupervisorButton
        supervisor={fakeSupervisor(() => vi.fn(), false)}
        queue={queue()}
        open={false}
        onToggle={vi.fn()}
      />,
    )
    const button = screen.getByRole('button', { name: 'Supervisor, off, 1 ask' })
    expect(button.textContent).toBe('SupervisorOff1')
    expect(button.querySelector('[data-on]')?.getAttribute('data-on')).toBe('false')
  })

  it('with nothing asked and nothing read, only the name and the dot', () => {
    const supervisor = fakeSupervisor(() => vi.fn(), true)
    render(
      <SupervisorButton
        supervisor={{ view: { ...supervisor.view!, asks: [] } }}
        queue={{ view: undefined }}
        open={false}
        onToggle={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: 'Supervisor, on' }).textContent).toBe('Supervisor')
  })

  it('is pressed while its drawer is open, and toggles it', () => {
    const onToggle = vi.fn()
    render(
      <SupervisorButton
        supervisor={fakeSupervisor(() => vi.fn())}
        queue={queue()}
        open
        onToggle={onToggle}
      />,
    )
    const button = screen.getByRole('button', { name: /Supervisor/ })
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(button.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(button)
    expect(onToggle).toHaveBeenCalledTimes(1)
  })
})
