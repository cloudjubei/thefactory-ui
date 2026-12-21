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
  FAKE_SCOPE_MEMORY,
  fakeOverseerSupervisor,
  fakeScopeManagerDefaults,
  fakeScopeMemory,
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

  it('switches and closes, with no chat of its own; says why it could not be read', () => {
    const supervisor = fakeSupervisor(() => vi.fn(), true)
    const onClose = vi.fn()
    render(
      <SupervisorDrawer
        {...props({ supervisor: { ...supervisor, error: 'Not read.' }, onClose })}
      />,
    )
    fireEvent.click(screen.getByRole('switch', { name: 'Supervisor' }))
    expect(supervisor.setEnabled).toHaveBeenCalledWith(false)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Open its chat' })).toBeNull()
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

  it('shows the scope’s manager defaults on the manager chip, with its fallback cleared from there', () => {
    const chip = vi.fn((_slot: LaunchModelChipSlot) => <span>chip</span>)
    const managerDefaults = fakeScopeManagerDefaults(() => vi.fn())
    render(<SupervisorDrawer {...props({ managerDefaults, renderModelChip: chip })} />)
    expect(screen.getByText('Manager defaults')).toBeTruthy()
    fireEvent.click(screen.getByText(managerDefaults.view.label))
    expect(chip.mock.calls.map(([slot]) => slot)).toEqual(
      expect.arrayContaining([managerDefaults.modelSlot, managerDefaults.fallbackSlot]),
    )
    expect(screen.getByText(managerDefaults.fallbackLine)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(managerDefaults.clearFallback).toHaveBeenCalled()
  })

  it('leaves the manager defaults out without them', () => {
    render(<SupervisorDrawer {...props({ supervisor: fakeOverseerSupervisor(() => vi.fn()) })} />)
    expect(screen.queryByText('Manager defaults')).toBeNull()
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

  it('has a Memory tab with its count only when given the scope’s memory', () => {
    const { rerender } = render(<SupervisorDrawer {...props()} />)
    expect(screen.queryByRole('tab', { name: 'Memory' })).toBeNull()
    rerender(<SupervisorDrawer {...props({ memory: fakeScopeMemory(() => vi.fn()) })} />)
    expect(within(tab('Memory')).getByTestId('count-memory').textContent).toBe('3')
  })

  it('shows the three sections on Memory, each row with who, how often and when, and opens a stop', () => {
    const onOpenRun = vi.fn()
    render(
      <SupervisorDrawer
        {...props({ memory: fakeScopeMemory(() => vi.fn()), onOpenRun, initialTab: 'memory' })}
      />,
    )
    expect(screen.getByText('What runs here keep in mind. Yours always stay.')).toBeTruthy()
    const faults = screen.getByLabelText('Known faults')
    expect(within(faults).getByText('Supervisor · Seen 7× · 20 min ago')).toBeTruthy()
    expect(within(screen.getByLabelText('Decisions')).getByText('You · 3 days ago')).toBeTruthy()
    expect(
      within(screen.getByLabelText('To watch')).getByText('Manager · Seen 2× · 9 hours ago'),
    ).toBeTruthy()
    fireEvent.click(within(faults).getByRole('button', { name: 'Open stop' }))
    expect(onOpenRun).toHaveBeenCalledWith('r7', { kind: 'project', projectId: 'tools' })
  })

  it('folds, edits, removes and adds through the memory', () => {
    const memory = fakeScopeMemory(() => vi.fn())
    render(<SupervisorDrawer {...props({ memory, initialTab: 'memory' })} />)
    const faults = screen.getByLabelText('Known faults')
    const heading = within(faults).getByRole('button', { name: 'Known faults 1' })
    expect(heading.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(heading)
    expect(memory.toggleSection).toHaveBeenCalledWith('fault')
    fireEvent.click(within(faults).getByRole('button', { name: 'Edit' }))
    expect(memory.startEdit).toHaveBeenCalledWith('sync-schemas')
    fireEvent.click(within(faults).getByRole('button', { name: 'Remove' }))
    expect(memory.remove).toHaveBeenCalledWith('sync-schemas')
    fireEvent.click(within(faults).getByRole('button', { name: 'Add to Known faults' }))
    expect(memory.startAdd).toHaveBeenCalledWith('fault')
  })

  it('edits in place with the kind, the words and the counter', () => {
    const memory = fakeScopeMemory(() => vi.fn(), FAKE_SCOPE_MEMORY, {
      draft: { kind: 'watch', text: 'Dark theme' },
      folded: new Set(['decision']),
    })
    render(<SupervisorDrawer {...props({ memory, initialTab: 'memory' })} />)
    expect(within(screen.getByLabelText('Decisions')).queryByText(/Group runs/)).toBeNull()
    const watch = screen.getByLabelText('To watch')
    expect((within(watch).getByLabelText('Entry') as HTMLInputElement).value).toBe('Dark theme')
    expect(within(watch).getByText('10 / 240')).toBeTruthy()
    expect(within(watch).getByRole('button', { name: 'Watch' }).getAttribute('aria-selected')).toBe(
      'true',
    )
    fireEvent.click(within(watch).getByRole('button', { name: 'Decision' }))
    expect(memory.setDraftKind).toHaveBeenCalledWith('decision')
    fireEvent.change(within(watch).getByLabelText('Entry'), { target: { value: 'Dark theme too' } })
    expect(memory.setDraftText).toHaveBeenCalledWith('Dark theme too')
    fireEvent.click(within(watch).getByRole('button', { name: 'Add' }))
    expect(memory.save).toHaveBeenCalled()
    fireEvent.click(within(watch).getByRole('button', { name: 'Cancel' }))
    expect(memory.cancel).toHaveBeenCalled()
  })

  it('offers Undo, says what changed meanwhile, and says when it is empty or full', () => {
    const memory = fakeScopeMemory(() => vi.fn(), FAKE_SCOPE_MEMORY, {
      removed: true,
      note: 'Saved on top.',
      fresh: new Set(['flaky-queue']),
    })
    const { rerender } = render(<SupervisorDrawer {...props({ memory, initialTab: 'memory' })} />)
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(memory.undo).toHaveBeenCalled()
    expect(screen.getByText('Saved on top.')).toBeTruthy()
    expect(screen.getByTestId('memory-fresh-flaky-queue')).toBeTruthy()
    rerender(
      <SupervisorDrawer
        {...props({
          memory: fakeScopeMemory(() => vi.fn(), { version: 0, entries: [] }),
          initialTab: 'memory',
        })}
      />,
    )
    expect(screen.getByText(/^Nothing kept yet\./)).toBeTruthy()
    const full = {
      version: 9,
      entries: Array.from({ length: 40 }, (_, i) => ({
        ...FAKE_SCOPE_MEMORY.entries[0]!,
        key: `k${i}`,
      })),
    }
    rerender(
      <SupervisorDrawer
        {...props({ memory: fakeScopeMemory(() => vi.fn(), full), initialTab: 'memory' })}
      />,
    )
    expect(screen.getByText('Full: 40 of 40. Remove one to add.')).toBeTruthy()
    expect(
      (screen.getByRole('button', { name: 'Add to Decisions' }) as HTMLButtonElement).disabled,
    ).toBe(true)
  })
})
