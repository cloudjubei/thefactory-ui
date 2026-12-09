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
vi.mock('../chat/ManagerCards', () => ({
  ManagerOutcomeCardView: (props: { card: { intervention: { what: string } } }) => (
    <span>{props.card.intervention.what}</span>
  ),
}))

import type { LaunchModelChipSlot } from '../../../headless/utils/launchAgentPickTypes'
import {
  fakeOverseerSupervisor,
  fakeSupervisor,
  fakeWorkQueue,
  FAKE_QUEUE_B,
} from '../../../headless/utils/testUtils/supervisorQueueFakes'
import { nativeLayouts, nativeScrolls } from './nativeTestMocks'
import SupervisorDrawer, { type SupervisorDrawerProps } from './SupervisorDrawer'

afterEach(() => {
  cleanup()
  nativeLayouts.clear()
  nativeScrolls.length = 0
})

const layOut = () => {
  nativeLayouts.set('queue-list', 40)
  nativeLayouts.set('story:tools/a', 0)
  nativeLayouts.set('story:tools/b', 150)
  nativeLayouts.set('story:tools/c', 300)
}

const props = (over: Partial<SupervisorDrawerProps> = {}): SupervisorDrawerProps => ({
  supervisor: fakeSupervisor(() => vi.fn()),
  queue: fakeWorkQueue(() => vi.fn()),
  scopeName: 'TheFactory Tools',
  onClose: vi.fn(),
  ...over,
})

const tab = (name: string) => screen.getByRole('tab', { name })

describe('SupervisorDrawer (native)', () => {
  it('heads with the title, the scope, the switch line and the slot meter', () => {
    render(<SupervisorDrawer {...props()} />)
    expect(screen.getByRole('heading').textContent).toBe('Supervisor')
    expect(screen.getByText('TheFactory Tools')).toBeTruthy()
    expect(screen.getByText(/^On: answers routine stops/)).toBeTruthy()
    expect(screen.getByText('7 of 10 working')).toBeTruthy()
    expect(screen.getByLabelText('7 of 10 slots in use')).toBeTruthy()
    expect(screen.getAllByTestId('slot-filled')).toHaveLength(7)
    expect(screen.getAllByTestId('slot-free')).toHaveLength(3)
  })

  it('names the runs waiting, and shows no meter or line before anything is read', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    const { rerender } = render(
      <SupervisorDrawer
        {...props({ queue: { ...queue, view: { ...queue.view!, waitingLine: '1 run waiting' } } })}
      />,
    )
    expect(screen.getByText('1 run waiting')).toBeTruthy()
    rerender(
      <SupervisorDrawer
        {...props({
          queue: { ...queue, view: undefined },
          supervisor: { ...fakeSupervisor(() => vi.fn()), view: undefined },
        })}
      />,
    )
    expect(screen.queryByTestId('slot-filled')).toBeNull()
    expect(screen.queryByText(/^On:/)).toBeNull()
  })

  it('switches, closes and opens its chat; says why it could not be read', () => {
    const supervisor = fakeSupervisor(() => vi.fn(), true)
    const onClose = vi.fn()
    const onOpenChat = vi.fn()
    render(
      <SupervisorDrawer
        {...props({ supervisor: { ...supervisor, error: 'Not read.' }, onClose, onOpenChat })}
      />,
    )
    fireEvent.click(screen.getByRole('switch', { name: 'Supervisor' }))
    expect(supervisor.setEnabled).toHaveBeenCalledWith(false)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Open its chat' }))
    expect(onOpenChat).toHaveBeenCalled()
    expect(screen.getByText('Not read.')).toBeTruthy()
  })

  it('counts asks and queue on the tabs and opens on Asks, with answers and Open run', () => {
    const onAnswer = vi.fn()
    const onOpenRun = vi.fn()
    render(<SupervisorDrawer {...props({ onAnswer, onOpenRun })} />)
    expect(tab('Asks').getAttribute('aria-selected')).toBe('true')
    expect(screen.getByTestId('count-asks').textContent).toBe('1')
    expect(screen.getByTestId('count-queue').textContent).toBe('3')
    expect(screen.queryByTestId('count-actions')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Fix main first' }))
    expect(onAnswer).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Open run' }))
    expect(onOpenRun).toHaveBeenCalledWith('r2', { kind: 'project', projectId: 'tools' })
  })

  it('says nothing waits when there are no asks', () => {
    const supervisor = fakeSupervisor(() => vi.fn())
    render(
      <SupervisorDrawer
        {...props({ supervisor: { ...supervisor, view: { ...supervisor.view!, asks: [] } } })}
      />,
    )
    expect(screen.getByText('Nothing waits for you.')).toBeTruthy()
    expect(screen.queryByTestId('count-asks')).toBeNull()
  })

  it('moves to Queue, opening a row’s work; opens on Queue with a row outlined', () => {
    const onOpenWork = vi.fn()
    const { rerender } = render(<SupervisorDrawer {...props({ onOpenWork })} />)
    fireEvent.click(tab('Queue'))
    fireEvent.click(screen.getByRole('button', { name: 'Open Beta' }))
    expect(onOpenWork).toHaveBeenCalledWith(expect.objectContaining({ entry: FAKE_QUEUE_B }))
    fireEvent.click(tab('Asks'))
    rerender(
      <SupervisorDrawer {...props({ initialTab: 'queue', highlightKey: 'story:tools/c' })} />,
    )
    expect(tab('Queue').getAttribute('aria-selected')).toBe('true')
    expect(within(screen.getByTestId('queue-row-highlighted')).getByText('Gamma')).toBeTruthy()
  })

  it('shows what it did, and says when it did nothing yet', () => {
    const { rerender } = render(<SupervisorDrawer {...props({ initialTab: 'actions' })} />)
    expect(screen.getByText('Retried Implement after a flaky check')).toBeTruthy()
    rerender(
      <SupervisorDrawer
        {...props({ initialTab: 'actions', supervisor: fakeOverseerSupervisor(() => vi.fn()) })}
      />,
    )
    expect(screen.getByText('Nothing yet.')).toBeTruthy()
  })

  it('on the Overseer, offers the fallback chip, clears a set model, and names it', () => {
    const chip = vi.fn((_slot: LaunchModelChipSlot) => <span>chip</span>)
    const supervisor = fakeOverseerSupervisor(() => vi.fn(), {
      runner: 'cli',
      cli: 'codex',
      model: 'gpt-5',
    })
    const { rerender } = render(
      <SupervisorDrawer {...props({ supervisor, renderFallbackChip: chip })} />,
    )
    expect(screen.getByText('Fallback model')).toBeTruthy()
    expect(screen.getByText('On a credit stop it moves the run to gpt-5')).toBeTruthy()
    expect(
      screen.getByText(
        'Also runs the supervisor’s own turns where no model is set, and a run’s manager when that run’s provider is down.',
      ),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Clear fallback model' }))
    expect(supervisor.setFallbackModel).toHaveBeenCalledWith(null)
    rerender(<SupervisorDrawer {...props({ supervisor: fakeOverseerSupervisor(() => vi.fn()) })} />)
    expect(screen.queryByText('Fallback model')).toBeNull()
    expect(screen.getByText('No fallback model: a credit stop waits for you.')).toBeTruthy()
    expect(
      screen.queryByText(
        'Also runs the supervisor’s own turns where no model is set, and a run’s manager when that run’s provider is down.',
      ),
    ).toBeNull()
  })

  it('offers no fallback outside the Overseer', () => {
    const chip = vi.fn(() => <span>chip</span>)
    render(<SupervisorDrawer {...props({ renderFallbackChip: chip })} />)
    expect(chip).not.toHaveBeenCalled()
  })

  it('opens on Queue scrolled to the outlined row, margin above it', () => {
    layOut()
    render(<SupervisorDrawer {...props({ initialTab: 'queue', highlightKey: 'story:tools/c' })} />)
    expect(nativeScrolls).toEqual([{ y: 332, animated: true }])
  })

  it('scrolls to the newly outlined row when a chip asks again', () => {
    layOut()
    const { rerender } = render(
      <SupervisorDrawer {...props({ initialTab: 'queue', highlightKey: 'story:tools/c' })} />,
    )
    rerender(
      <SupervisorDrawer {...props({ initialTab: 'queue', highlightKey: 'story:tools/b' })} />,
    )
    expect(nativeScrolls.at(-1)).toEqual({ y: 182, animated: true })
  })

  it('scrolls once the outlined row arrives with the queue', () => {
    layOut()
    const queue = fakeWorkQueue(() => vi.fn())
    const { rerender } = render(
      <SupervisorDrawer
        {...props({
          queue: { ...queue, view: undefined },
          initialTab: 'queue',
          highlightKey: 'story:tools/c',
        })}
      />,
    )
    expect(nativeScrolls).toEqual([])
    rerender(
      <SupervisorDrawer
        {...props({ queue, initialTab: 'queue', highlightKey: 'story:tools/c' })}
      />,
    )
    expect(nativeScrolls).toEqual([{ y: 332, animated: true }])
  })

  it('does not scroll without an outlined row, nor above the top', () => {
    layOut()
    nativeLayouts.set('queue-list', 4)
    const { rerender } = render(<SupervisorDrawer {...props({ initialTab: 'queue' })} />)
    expect(nativeScrolls).toEqual([])
    rerender(
      <SupervisorDrawer {...props({ initialTab: 'queue', highlightKey: 'story:tools/a' })} />,
    )
    expect(nativeScrolls).toEqual([{ y: 0, animated: true }])
  })
})
