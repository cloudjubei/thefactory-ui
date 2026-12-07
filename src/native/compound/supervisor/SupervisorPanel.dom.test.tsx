import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('react-native', async () => (await import('./nativeTestMocks')).reactNativeMock)
vi.mock('../../hooks/useNativeTheme', async () => {
  const tokens = await import('../../../tokens/native')
  return {
    useNativeTheme: () => ({ theme: tokens.nativeLightTheme, status: tokens.nativeLightStatus }),
  }
})
const outcome = vi.hoisted(() => vi.fn())
vi.mock('../chat/ManagerCards', () => ({
  ManagerOutcomeCardView: (props: { card: { intervention: { what: string } } }) => {
    outcome(props)
    return <span>{props.card.intervention.what}</span>
  },
}))

import type { LaunchModelChipSlot } from '../../../headless/utils/launchAgentPickTypes'
import {
  fakeOverseerSupervisor,
  fakeSupervisor,
} from '../../../headless/utils/testUtils/supervisorQueueFakes'
import SupervisorPanel from './SupervisorPanel'

afterEach(() => {
  cleanup()
  outcome.mockClear()
})

describe('SupervisorPanel (native)', () => {
  it('switches the supervisor off from on', () => {
    const on = fakeSupervisor(() => vi.fn(), true)
    render(<SupervisorPanel supervisor={on} />)
    const sw = screen.getByRole('switch', { name: 'Supervisor' })
    expect(sw.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(sw)
    expect(on.setEnabled).toHaveBeenCalledWith(false)
  })

  it('switches it on from off', () => {
    const off = fakeSupervisor(() => vi.fn(), false)
    render(<SupervisorPanel supervisor={off} />)
    expect(screen.getByText(/^Off:/)).toBeTruthy()
    fireEvent.click(screen.getByRole('switch', { name: 'Supervisor' }))
    expect(off.setEnabled).toHaveBeenCalledWith(true)
  })

  it('shows what it did on the manager’s own outcome card', () => {
    const supervisor = fakeSupervisor(() => vi.fn())
    render(<SupervisorPanel supervisor={supervisor} />)
    expect(screen.getByText('Retried Implement after a flaky check')).toBeTruthy()
    expect(outcome).toHaveBeenCalledWith(
      expect.objectContaining({
        card: supervisor.view!.actions[0]!.card,
        standing: supervisor.view!.actions[0]!.standing,
      }),
    )
  })

  it('shows what it asks with the recommended answer, and opens the run on press', () => {
    const onOpenRun = vi.fn()
    render(<SupervisorPanel supervisor={fakeSupervisor(() => vi.fn())} onOpenRun={onOpenRun} />)
    expect(screen.getByText('main fails its own checks. Fix main first, or carry on?')).toBeTruthy()
    expect(screen.getByText('Recommended')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open Queue panel' }))
    expect(onOpenRun).toHaveBeenCalledWith('r2', { kind: 'project', projectId: 'tools' })
  })

  it('answers with a ready answer when the host takes one', () => {
    const onAnswer = vi.fn()
    render(<SupervisorPanel supervisor={fakeSupervisor(() => vi.fn())} onAnswer={onAnswer} />)
    fireEvent.click(screen.getByRole('button', { name: 'Fix main first' }))
    expect(onAnswer).toHaveBeenCalledWith(
      expect.objectContaining({ runId: 'r2' }),
      expect.objectContaining({ choice: 'retry', recommended: true }),
    )
  })

  it('links to its chat when the host has one', () => {
    const onOpenChat = vi.fn()
    render(<SupervisorPanel supervisor={fakeSupervisor(() => vi.fn())} onOpenChat={onOpenChat} />)
    fireEvent.click(screen.getByRole('button', { name: 'Open its chat' }))
    expect(onOpenChat).toHaveBeenCalled()
  })

  it('offers no fallback picker outside the Overseer', () => {
    const chip = vi.fn(() => <span>chip</span>)
    render(<SupervisorPanel supervisor={fakeSupervisor(() => vi.fn())} renderFallbackChip={chip} />)
    expect(chip).not.toHaveBeenCalled()
    expect(screen.queryByText('Fallback model')).toBeNull()
  })

  it('on the Overseer with none set, says a credit stop waits and offers the chip without Clear', () => {
    const chip = vi.fn((_slot: LaunchModelChipSlot) => <span>chip</span>)
    render(
      <SupervisorPanel
        supervisor={fakeOverseerSupervisor(() => vi.fn())}
        renderFallbackChip={chip}
      />,
    )
    expect(screen.getByText('Fallback model')).toBeTruthy()
    expect(screen.getByText('No fallback model: a credit stop waits for you.')).toBeTruthy()
    expect(chip.mock.lastCall?.[0]).toMatchObject({ api: false, cli: undefined, model: undefined })
    expect(screen.queryByRole('button', { name: 'Clear fallback model' })).toBeNull()
  })

  it('on the Overseer with one set, hands the chip the model, sets its picks and clears it', () => {
    const supervisor = fakeOverseerSupervisor(() => vi.fn(), {
      runner: 'cli',
      cli: 'codex',
      model: 'gpt-5',
    })
    const chip = vi.fn((_slot: LaunchModelChipSlot) => <span>chip</span>)
    render(<SupervisorPanel supervisor={supervisor} renderFallbackChip={chip} />)
    expect(screen.getByText('On a credit stop it moves the run to gpt-5')).toBeTruthy()
    const slot = chip.mock.lastCall![0]
    expect(slot).toMatchObject({ api: false, cli: 'codex', model: 'gpt-5' })
    slot.onPick('gpt-5-mini')
    expect(supervisor.setFallbackModel).toHaveBeenCalledWith({
      runner: 'cli',
      cli: 'codex',
      model: 'gpt-5-mini',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Clear fallback model' }))
    expect(supervisor.setFallbackModel).toHaveBeenLastCalledWith(null)
  })

  it('on the Overseer without a chip from the host, only names the fallback', () => {
    render(<SupervisorPanel supervisor={fakeOverseerSupervisor(() => vi.fn())} />)
    expect(screen.getByText('No fallback model: a credit stop waits for you.')).toBeTruthy()
    expect(screen.queryByText('Fallback model')).toBeNull()
  })
})
