import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LaunchModelChipSlot } from '../../../headless/utils/launchAgentPickTypes'
import {
  fakeOverseerSupervisor,
  fakeSupervisor,
  fakeWorkQueue,
  FAKE_QUEUE_B,
} from '../../../headless/utils/testUtils/supervisorQueueFakes'
import SupervisorDrawer, { type SupervisorDrawerProps } from './SupervisorDrawer'

afterEach(cleanup)

const props = (over: Partial<SupervisorDrawerProps> = {}): SupervisorDrawerProps => ({
  supervisor: fakeSupervisor(() => vi.fn()),
  queue: fakeWorkQueue(() => vi.fn()),
  scopeName: 'TheFactory Tools',
  onClose: vi.fn(),
  ...over,
})

const tab = (name: RegExp) => screen.getByRole('tab', { name })
const panel = () => screen.getByRole('tabpanel')

describe('SupervisorDrawer', () => {
  it('heads with the title, the scope, what the switch means now and the slots in use', () => {
    render(<SupervisorDrawer {...props()} />)
    const drawer = screen.getByRole('complementary', { name: 'Supervisor' })
    expect(within(drawer).getByRole('heading', { name: 'Supervisor' })).toBeTruthy()
    expect(screen.getByText('TheFactory Tools')).toBeTruthy()
    expect(screen.getByText(/^On: answers routine stops/)).toBeTruthy()
    expect(screen.getByText('7 of 10 working')).toBeTruthy()
    const meter = screen.getByRole('img', { name: '7 of 10 slots in use' })
    const cells = [...meter.querySelectorAll('[data-filled]')].map((c) =>
      c.getAttribute('data-filled'),
    )
    expect(cells).toEqual([...Array(7).fill('true'), ...Array(3).fill('false')])
  })

  it('names the runs waiting for a slot beside the meter', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    render(
      <SupervisorDrawer
        {...props({ queue: { ...queue, view: { ...queue.view!, waitingLine: '1 run waiting' } } })}
      />,
    )
    expect(screen.getByText('1 run waiting')).toBeTruthy()
  })

  it('shows no meter before the slots are read, and no switch line before the supervisor is', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    const { capLine: _line, slots: _slots, ...unread } = queue.view!
    render(
      <SupervisorDrawer
        {...props({
          queue: { ...queue, view: unread },
          supervisor: { ...fakeSupervisor(() => vi.fn()), view: undefined },
        })}
      />,
    )
    expect(screen.queryByRole('img', { name: /slots in use/ })).toBeNull()
    expect(screen.queryByText(/^On:/)).toBeNull()
    expect((screen.getByRole('switch', { name: 'Supervisor' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
  })

  it('switches it off and on, closes, and opens its chat', () => {
    const supervisor = fakeSupervisor(() => vi.fn(), true)
    const onClose = vi.fn()
    const onOpenChat = vi.fn()
    render(<SupervisorDrawer {...props({ supervisor, onClose, onOpenChat })} />)
    fireEvent.click(screen.getByRole('switch', { name: 'Supervisor' }))
    expect(supervisor.setEnabled).toHaveBeenCalledWith(false)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Open its chat' }))
    expect(onOpenChat).toHaveBeenCalled()
  })

  it('offers no chat button without a chat', () => {
    render(<SupervisorDrawer {...props()} />)
    expect(screen.queryByRole('button', { name: 'Open its chat' })).toBeNull()
  })

  it('says when it is off, and why it could not be read', () => {
    const supervisor = fakeSupervisor(() => vi.fn(), false)
    render(
      <SupervisorDrawer
        {...props({ supervisor: { ...supervisor, error: 'The supervisor could not be read.' } })}
      />,
    )
    expect(screen.getByText('Off: every stop waits for you.')).toBeTruthy()
    expect(screen.getByText('The supervisor could not be read.')).toBeTruthy()
  })

  it('counts the asks and the queue on their tabs, and opens on Asks', () => {
    render(<SupervisorDrawer {...props()} />)
    expect(tab(/^Asks/).getAttribute('aria-selected')).toBe('true')
    expect(tab(/^Asks/).querySelector('[data-count="asks"]')?.textContent).toBe('1')
    expect(tab(/^Queue/).querySelector('[data-count="queue"]')?.textContent).toBe('3')
    expect(tab(/^What it did/).querySelector('[data-count]')).toBeNull()
  })

  it('shows each ask with its answers and Open run on Asks', () => {
    const onAnswer = vi.fn()
    const onOpenRun = vi.fn()
    render(<SupervisorDrawer {...props({ onAnswer, onOpenRun })} />)
    expect(
      within(panel()).getByText('main fails its own checks. Fix main first, or carry on?'),
    ).toBeTruthy()
    fireEvent.click(within(panel()).getByRole('button', { name: /Fix main first/ }))
    expect(onAnswer).toHaveBeenCalledWith(
      expect.objectContaining({ runId: 'r2' }),
      expect.objectContaining({ choice: 'retry' }),
    )
    fireEvent.click(within(panel()).getByRole('button', { name: 'Open run' }))
    expect(onOpenRun).toHaveBeenCalledWith('r2', { kind: 'project', projectId: 'tools' })
  })

  it('says nothing waits when there are no asks, and counts none', () => {
    const supervisor = fakeSupervisor(() => vi.fn())
    render(
      <SupervisorDrawer
        {...props({ supervisor: { ...supervisor, view: { ...supervisor.view!, asks: [] } } })}
      />,
    )
    expect(within(panel()).getByText('Nothing waits for you.')).toBeTruthy()
    expect(tab(/^Asks/).querySelector('[data-count]')).toBeNull()
  })

  it('lists the queue on Queue, opening a row’s work', () => {
    const onOpenWork = vi.fn()
    render(<SupervisorDrawer {...props({ onOpenWork })} />)
    fireEvent.click(tab(/^Queue/))
    expect(tab(/^Queue/).getAttribute('aria-selected')).toBe('true')
    expect(within(panel()).getByText(/^Starts in this order/)).toBeTruthy()
    fireEvent.click(within(panel()).getByText('Beta'))
    expect(onOpenWork).toHaveBeenCalledWith(expect.objectContaining({ entry: FAKE_QUEUE_B }))
  })

  it('says the queue is empty on Queue', () => {
    render(
      <SupervisorDrawer
        {...props({ queue: fakeWorkQueue(() => vi.fn(), true), initialTab: 'queue' })}
      />,
    )
    expect(within(panel()).getByText(/Nothing queued/)).toBeTruthy()
  })

  it('opens on Queue with a row outlined, and moves there when a chip asks again', () => {
    const { rerender } = render(
      <SupervisorDrawer {...props({ initialTab: 'queue', highlightKey: 'story:tools/b' })} />,
    )
    const lit = () => panel().querySelector('[data-highlighted]')
    expect(lit()?.textContent).toContain('Beta')
    fireEvent.click(tab(/^Asks/))
    expect(lit()).toBeNull()
    rerender(
      <SupervisorDrawer {...props({ initialTab: 'queue', highlightKey: 'story:tools/c' })} />,
    )
    expect(tab(/^Queue/).getAttribute('aria-selected')).toBe('true')
    expect(lit()?.textContent).toContain('Gamma')
  })

  it('shows what it did on the manager’s Handled cards, opening the run', () => {
    const onOpenRun = vi.fn()
    render(<SupervisorDrawer {...props({ onOpenRun, initialTab: 'actions' })} />)
    expect(within(panel()).getByText('Retried Implement after a flaky check')).toBeTruthy()
    expect(within(panel()).getByText('Handled')).toBeTruthy()
    fireEvent.click(within(panel()).getByText('Retried Implement after a flaky check'))
    expect(onOpenRun).toHaveBeenCalledWith('r1', { kind: 'project', projectId: 'tools' })
  })

  it('says it did nothing yet', () => {
    render(
      <SupervisorDrawer
        {...props({
          supervisor: fakeOverseerSupervisor(() => vi.fn()),
          initialTab: 'actions',
        })}
      />,
    )
    expect(within(panel()).getByText('Nothing yet.')).toBeTruthy()
  })

  it('offers no fallback model outside the Overseer', () => {
    const chip = vi.fn(() => <span>chip</span>)
    render(<SupervisorDrawer {...props({ renderFallbackChip: chip })} />)
    expect(chip).not.toHaveBeenCalled()
    expect(screen.queryByText('Fallback model')).toBeNull()
  })

  it('on the Overseer with none set, offers the chip without Clear and says a credit stop waits', () => {
    const chip = vi.fn((_slot: LaunchModelChipSlot) => <span>chip</span>)
    render(
      <SupervisorDrawer
        {...props({
          supervisor: fakeOverseerSupervisor(() => vi.fn()),
          scopeName: 'Whole Overseer',
          renderFallbackChip: chip,
        })}
      />,
    )
    expect(screen.getByText('Fallback model')).toBeTruthy()
    expect(screen.getByText('No fallback model: a credit stop waits for you.')).toBeTruthy()
    expect(
      screen.queryByText(
        'Also runs the supervisor’s own turns where no model is set, and a run’s manager when that run’s provider is down.',
      ),
    ).toBeNull()
    expect(chip.mock.lastCall?.[0]).toMatchObject({ api: false, cli: undefined })
    expect(screen.queryByRole('button', { name: 'Clear fallback model' })).toBeNull()
  })

  it('on the Overseer with one set, hands the chip the model and clears it', () => {
    const supervisor = fakeOverseerSupervisor(() => vi.fn(), {
      runner: 'cli',
      cli: 'codex',
      model: 'gpt-5',
    })
    const chip = vi.fn((_slot: LaunchModelChipSlot) => <span>chip</span>)
    render(<SupervisorDrawer {...props({ supervisor, renderFallbackChip: chip })} />)
    expect(screen.getByText('On a credit stop it moves the run to gpt-5')).toBeTruthy()
    expect(
      screen.getByText(
        'Also runs the supervisor’s own turns where no model is set, and a run’s manager when that run’s provider is down.',
      ),
    ).toBeTruthy()
    chip.mock.lastCall![0].onPick('gpt-5-mini')
    expect(supervisor.setFallbackModel).toHaveBeenCalledWith({
      runner: 'cli',
      cli: 'codex',
      model: 'gpt-5-mini',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Clear fallback model' }))
    expect(supervisor.setFallbackModel).toHaveBeenLastCalledWith(null)
  })

  it('on the Overseer without a chip from the host, only names the fallback', () => {
    render(<SupervisorDrawer {...props({ supervisor: fakeOverseerSupervisor(() => vi.fn()) })} />)
    expect(screen.getByText('No fallback model: a credit stop waits for you.')).toBeTruthy()
    expect(screen.queryByText('Fallback model')).toBeNull()
  })
})
