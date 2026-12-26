import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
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
import { supervisorCauseAsks } from '../../../headless/utils/supervisorCauseAsk'
import {
  SUPERVISOR_CAUSE_COPY,
  SUPERVISOR_CAUSE_UNDO_MS,
} from '../../../headless/utils/supervisorCauseAskConstants'
import type { SupervisorCauseAskView } from '../../../headless/utils/supervisorCauseAskTypes'
import { MISSED_CAUSE, MISSED_STOPS } from '../../../testing/missedAnswerStops'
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

  it('switches it off and on, and closes; it has no chat of its own to open', () => {
    const supervisor = fakeSupervisor(() => vi.fn(), true)
    const onClose = vi.fn()
    render(<SupervisorDrawer {...props({ supervisor, onClose })} />)
    fireEvent.click(screen.getByRole('switch', { name: 'Supervisor' }))
    expect(supervisor.setEnabled).toHaveBeenCalledWith(false)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalled()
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

  it('tells the host of a run that missed the answer when it closes before the answer went', async () => {
    const base = fakeSupervisor(() => vi.fn())
    const causeAsks = supervisorCauseAsks([MISSED_CAUSE], MISSED_STOPS, [])
    const onMissed = vi.fn()
    const onAnswer = vi.fn((ask: { runId: string }) =>
      ask.runId === 'run-timer' ? Promise.reject(new Error('offline')) : Promise.resolve(),
    )
    const { unmount } = render(
      <SupervisorDrawer
        {...props({
          supervisor: { ...base, view: { ...base.view!, asks: [], causeAsks } },
          onAnswer,
          onMissed,
        })}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /^Try again — all 3/ }))
    unmount()
    await act(async () => undefined)
    expect(onAnswer).toHaveBeenCalledTimes(3)
    expect(onMissed.mock.calls.map(([run]) => [run.runId, run.why])).toEqual([
      ['run-timer', 'failed'],
    ])
  })

  it('keeps the card of an answer that missed a run, naming it, once its runs leave the list', async () => {
    vi.useFakeTimers()
    const base = fakeSupervisor(() => vi.fn())
    const [cause] = supervisorCauseAsks([MISSED_CAUSE], MISSED_STOPS, [])
    const onOpenRun = vi.fn()
    const onAnswer = vi.fn((ask: { runId: string }) =>
      ask.runId === 'run-timer'
        ? Promise.reject({
            isAxiosError: true,
            response: { status: 409, data: { code: 'stop-moved-on' } },
          })
        : Promise.resolve(),
    )
    const drawer = (causeAsks: SupervisorCauseAskView[]) => (
      <SupervisorDrawer
        {...props({
          supervisor: { ...base, view: { ...base.view!, asks: [], causeAsks } },
          onAnswer,
          onOpenRun,
        })}
      />
    )
    const { rerender } = render(drawer([cause!]))
    fireEvent.click(screen.getByRole('button', { name: /^Try again — all 3/ }))
    await act(() => vi.advanceTimersByTimeAsync(SUPERVISOR_CAUSE_UNDO_MS))
    vi.useRealTimers()
    expect(onAnswer).toHaveBeenCalledTimes(3)
    rerender(drawer([]))
    expect(document.body.textContent).toContain('Answered for 2 of 3 runs: Try again.')
    expect(document.body.textContent).toContain(
      '“A timer on each step” had moved on, so it did not take the answer.',
    )
    fireEvent.click(screen.getByRole('button', { name: /^Open run/ }))
    expect(onOpenRun).toHaveBeenCalledWith('run-timer', {
      kind: 'project',
      projectId: 'recipes-web',
    })
  })

  it('asks again only for the run an answer did not reach, as an ask of its own', async () => {
    vi.useFakeTimers()
    const base = fakeSupervisor(() => vi.fn())
    const causeAsks = supervisorCauseAsks([MISSED_CAUSE], MISSED_STOPS, [])
    const onAnswer = vi.fn((ask: { runId: string }) =>
      ask.runId === 'run-timer' ? Promise.reject(new Error('Network Error')) : Promise.resolve(),
    )
    render(
      <SupervisorDrawer
        {...props({
          supervisor: { ...base, view: { ...base.view!, asks: [], causeAsks } },
          onAnswer,
        })}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /^Try again — all 3/ }))
    await act(() => vi.advanceTimersByTimeAsync(SUPERVISOR_CAUSE_UNDO_MS))
    expect(document.body.textContent).toContain('Answered for 2 of 3 runs: Try again.')
    expect(screen.queryByRole('button', { name: /— all/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /^Try again/ }))
    expect(screen.queryByRole('button', { name: /^Try again/ })).toBeNull()
    await act(() => vi.advanceTimersByTimeAsync(SUPERVISOR_CAUSE_UNDO_MS))
    vi.useRealTimers()
    expect(onAnswer).toHaveBeenCalledTimes(4)
    expect(onAnswer.mock.calls[3]![0]).toMatchObject({ runId: 'run-timer' })
    await act(async () => undefined)
  })

  it('shows an answer for one run of a cause at once, with Undo, and sends it once the time is over', async () => {
    vi.useFakeTimers()
    const base = fakeSupervisor(() => vi.fn())
    const causeAsks = supervisorCauseAsks([MISSED_CAUSE], MISSED_STOPS, [])
    const onAnswer = vi.fn((_ask: { runId: string }) => Promise.resolve())
    render(
      <SupervisorDrawer
        {...props({
          supervisor: { ...base, view: { ...base.view!, asks: [], causeAsks } },
          onAnswer,
        })}
      />,
    )
    const said = () => document.body.textContent ?? ''
    const again = () => screen.queryAllByRole('button', { name: /^Try again/ })
    fireEvent.click(screen.getByRole('button', { name: SUPERVISOR_CAUSE_COPY.alone }))
    expect(again()).toHaveLength(3)
    fireEvent.click(again()[0]!)
    expect(again()).toHaveLength(2)
    expect(said()).toContain('Answered for this run: Try again.')
    fireEvent.click(screen.getByRole('button', { name: SUPERVISOR_CAUSE_COPY.undo }))
    expect(again()).toHaveLength(3)
    await act(() => vi.advanceTimersByTimeAsync(SUPERVISOR_CAUSE_UNDO_MS))
    expect(onAnswer).not.toHaveBeenCalled()
    fireEvent.click(again()[0]!)
    await act(() => vi.advanceTimersByTimeAsync(SUPERVISOR_CAUSE_UNDO_MS))
    vi.useRealTimers()
    expect(onAnswer.mock.calls.map(([ask]) => ask.runId)).toEqual(['run-print'])
    expect(again()).toHaveLength(2)
    expect(said()).not.toContain('Print a recipe')
  })

  it.each([
    { answer: /^Try again — all 2/, confirm: undefined, shut: false },
    { answer: /^Try again — all 2/, confirm: undefined, shut: true },
    { answer: /^Stop all 2/, confirm: SUPERVISOR_CAUSE_COPY.stopAllYes, shut: false },
    { answer: /^Stop all 2/, confirm: SUPERVISOR_CAUSE_COPY.stopAllYes, shut: true },
  ])(
    'sends an answer only to the runs it was given to, whatever stops on their cause meanwhile ($answer, shut $shut)',
    async ({ answer, confirm, shut }) => {
      vi.useFakeTimers()
      const base = fakeSupervisor(() => vi.fn())
      const onAnswer = vi.fn((_ask: { runId: string }) => Promise.resolve())
      const drawer = (count: number) => (
        <SupervisorDrawer
          {...props({
            supervisor: {
              ...base,
              view: {
                ...base.view!,
                asks: [],
                causeAsks: supervisorCauseAsks(
                  [{ ...MISSED_CAUSE, runIds: MISSED_CAUSE.runIds.slice(0, count) }],
                  MISSED_STOPS,
                  [],
                ),
              },
            },
            onAnswer,
          })}
        />
      )
      const { rerender, unmount } = render(drawer(2))
      fireEvent.click(screen.getByRole('button', { name: answer }))
      if (confirm) {
        rerender(drawer(3))
        expect(document.body.textContent).toContain(SUPERVISOR_CAUSE_COPY.stopAllConfirm(2))
        fireEvent.click(screen.getByRole('button', { name: confirm }))
      }
      rerender(drawer(3))
      expect(document.body.textContent).toContain('Answered for all 2 runs')
      if (shut) unmount()
      await act(() => vi.advanceTimersByTimeAsync(SUPERVISOR_CAUSE_UNDO_MS))
      vi.useRealTimers()
      expect(onAnswer.mock.calls.map(([ask]) => ask.runId)).toEqual(['run-print', 'run-units'])
      if (!shut) expect(document.body.textContent).toContain('A timer on each step')
    },
  )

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

  it('shows the scope’s manager defaults on the manager chip, with its fallback cleared from there', () => {
    const chip = vi.fn((_slot: LaunchModelChipSlot) => <span>chip</span>)
    const managerDefaults = fakeScopeManagerDefaults(() => vi.fn())
    render(<SupervisorDrawer {...props({ managerDefaults, renderModelChip: chip })} />)
    const section = screen.getByRole('region', { name: 'Manager defaults' })
    expect(within(section).getByText(managerDefaults.view.label)).toBeTruthy()
    fireEvent.click(within(section).getByText(managerDefaults.view.label))
    expect(chip.mock.calls.map(([slot]) => slot)).toEqual(
      expect.arrayContaining([managerDefaults.modelSlot, managerDefaults.fallbackSlot]),
    )
    expect(within(section).getByText(managerDefaults.fallbackLine)).toBeTruthy()
    fireEvent.click(within(section).getByRole('button', { name: 'Clear' }))
    expect(managerDefaults.clearFallback).toHaveBeenCalled()
  })

  it('leaves the manager defaults out without them, and never shows a supervisor model', () => {
    render(<SupervisorDrawer {...props({ supervisor: fakeOverseerSupervisor(() => vi.fn()) })} />)
    expect(screen.queryByRole('region', { name: 'Manager defaults' })).toBeNull()
    expect(screen.queryByText(/Fallback model/)).toBeNull()
  })

  it('has a Memory tab counting the scope’s entries only when given its memory', () => {
    const { rerender } = render(<SupervisorDrawer {...props()} />)
    expect(screen.queryByRole('tab', { name: /^Memory/ })).toBeNull()
    rerender(<SupervisorDrawer {...props({ memory: fakeScopeMemory(() => vi.fn()) })} />)
    expect(tab(/^Memory/).querySelector('[data-count="memory"]')?.textContent).toBe('3')
  })

  it('shows decisions, known faults and things to watch on Memory, each row with who, how often and when', () => {
    const onOpenRun = vi.fn()
    const memory = fakeScopeMemory(() => vi.fn())
    render(<SupervisorDrawer {...props({ memory, onOpenRun, initialTab: 'memory' })} />)
    expect(
      within(panel()).getByText('What runs here keep in mind. Yours always stay.'),
    ).toBeTruthy()
    const sections = within(panel()).getAllByRole('region')
    expect(sections.map((s) => s.getAttribute('aria-label'))).toEqual([
      'Decisions',
      'Known faults',
      'To watch',
    ])
    expect(within(sections[0]!).getByText('You · 3 days ago')).toBeTruthy()
    expect(within(sections[1]!).getByText('Supervisor · Seen 7× · 20 min ago')).toBeTruthy()
    expect(within(sections[2]!).getByText('Manager · Seen 2× · 9 hours ago')).toBeTruthy()
    expect(within(sections[0]!).queryByRole('button', { name: 'Open stop' })).toBeNull()
    fireEvent.click(within(sections[1]!).getByRole('button', { name: 'Open stop' }))
    expect(onOpenRun).toHaveBeenCalledWith('r7', { kind: 'project', projectId: 'tools' })
  })

  it('folds a section by its heading, edits, removes and adds through the memory', () => {
    const memory = fakeScopeMemory(() => vi.fn())
    render(<SupervisorDrawer {...props({ memory, initialTab: 'memory' })} />)
    const faults = within(panel()).getByRole('region', { name: 'Known faults' })
    const heading = within(faults).getByRole('button', { name: /^Known faults/ })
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

  it('shows a folded section as its heading and count only', () => {
    const memory = fakeScopeMemory(() => vi.fn(), FAKE_SCOPE_MEMORY, { folded: new Set(['fault']) })
    render(<SupervisorDrawer {...props({ memory, initialTab: 'memory' })} />)
    const faults = within(panel()).getByRole('region', { name: 'Known faults' })
    expect(
      within(faults)
        .getByRole('button', { name: /^Known faults/ })
        .getAttribute('aria-expanded'),
    ).toBe('false')
    expect(faults.querySelector('[data-count="fault"]')?.textContent).toBe('1')
    expect(within(faults).queryByText(/Backend typecheck/)).toBeNull()
  })

  it('edits a row in place with the kind, the words and the counter, saving or cancelling', () => {
    const memory = fakeScopeMemory(() => vi.fn(), FAKE_SCOPE_MEMORY, {
      draft: { key: 'merge-main', kind: 'decision', text: 'Merge into main.' },
    })
    render(<SupervisorDrawer {...props({ memory, initialTab: 'memory' })} />)
    const decisions = within(panel()).getByRole('region', { name: 'Decisions' })
    const words = within(decisions).getByRole('textbox', { name: 'Entry' }) as HTMLTextAreaElement
    expect(words.value).toBe('Merge into main.')
    expect(words.getAttribute('placeholder')).toBe('One line, plain words')
    expect(within(decisions).getByText('16 / 240')).toBeTruthy()
    const kinds = within(decisions).getByRole('group', { name: 'Kind' })
    expect(
      within(kinds).getByRole('button', { name: 'Decision' }).getAttribute('aria-pressed'),
    ).toBe('true')
    fireEvent.click(within(kinds).getByRole('button', { name: 'Watch' }))
    expect(memory.setDraftKind).toHaveBeenCalledWith('watch')
    fireEvent.change(words, { target: { value: 'Merge into main, never dev.' } })
    expect(memory.setDraftText).toHaveBeenCalledWith('Merge into main, never dev.')
    fireEvent.click(within(decisions).getByRole('button', { name: 'Save' }))
    expect(memory.save).toHaveBeenCalled()
    fireEvent.click(within(decisions).getByRole('button', { name: 'Cancel' }))
    expect(memory.cancel).toHaveBeenCalled()
  })

  it('offers Undo after a removal, and says what changed meanwhile', () => {
    const memory = fakeScopeMemory(() => vi.fn(), FAKE_SCOPE_MEMORY, {
      removed: true,
      note: 'A manager added an entry while you were editing.',
      fresh: new Set(['flaky-queue']),
    })
    render(<SupervisorDrawer {...props({ memory, initialTab: 'memory' })} />)
    expect(within(panel()).getByText('Removed.')).toBeTruthy()
    fireEvent.click(within(panel()).getByRole('button', { name: 'Undo' }))
    expect(memory.undo).toHaveBeenCalled()
    expect(within(panel()).getByRole('status').textContent).toBe(
      'A manager added an entry while you were editing.',
    )
    expect(panel().querySelector('[data-fresh]')?.getAttribute('data-memory-row')).toBe(
      'flaky-queue',
    )
  })

  it('says when nothing is kept, and when it is full with Add off', () => {
    const { rerender } = render(
      <SupervisorDrawer
        {...props({
          memory: fakeScopeMemory(() => vi.fn(), { version: 0, entries: [] }),
          initialTab: 'memory',
        })}
      />,
    )
    expect(within(panel()).getByText(/^Nothing kept yet\./)).toBeTruthy()
    const full = {
      version: 9,
      entries: Array.from({ length: 40 }, (_, i) => ({
        ...FAKE_SCOPE_MEMORY.entries[1]!,
        key: `k${i}`,
      })),
    }
    rerender(
      <SupervisorDrawer
        {...props({ memory: fakeScopeMemory(() => vi.fn(), full), initialTab: 'memory' })}
      />,
    )
    expect(within(panel()).getByText('Full: 40 of 40. Remove one to add.')).toBeTruthy()
    const add = within(panel()).getByRole('button', {
      name: 'Add to Known faults',
    }) as HTMLButtonElement
    expect(add.disabled).toBe(true)
  })
})
