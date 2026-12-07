import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useMemo, useState } from 'react'
import type { WorkQueueEntry, WorkQueueRead } from 'thefactory-tools/types'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { workQueueView } from '../../../headless/utils/workQueue'
import {
  FAKE_QUEUE_A,
  FAKE_QUEUE_B,
  FAKE_QUEUE_C,
  FAKE_QUEUE_D,
  fakeWorkQueue,
} from '../../../headless/utils/testUtils/supervisorQueueFakes'
import QueueChip from './QueueChip'

afterEach(cleanup)

function InRow({ children, onRow }: { children: React.ReactNode; onRow: () => void }) {
  return (
    <div data-row onClick={onRow} onKeyDown={onRow}>
      {children}
    </div>
  )
}

describe('QueueChip', () => {
  it('names a queued entry’s place, toned by where it stands', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    const { rerender } = render(
      <QueueChip queue={queue} entry={FAKE_QUEUE_B} startable onOpenQueue={vi.fn()} />,
    )
    const next = screen.getByRole('button', { name: 'Queue #2' })
    expect(next.getAttribute('data-tone')).toBe('review')
    expect(next.getAttribute('title')).toBe('Next · open the queue')
    rerender(<QueueChip queue={queue} entry={FAKE_QUEUE_C} startable onOpenQueue={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Queue #3' }).getAttribute('data-tone')).toBe(
      'on_hold',
    )
    rerender(
      <QueueChip queue={queue} entry={FAKE_QUEUE_A} startable={false} onOpenQueue={vi.fn()} />,
    )
    expect(screen.getByRole('button', { name: 'Queue #1' }).getAttribute('data-tone')).toBe(
      'running',
    )
  })

  it('opens the queue on the entry, and the click and keys never reach the row', () => {
    const onOpenQueue = vi.fn()
    const onRow = vi.fn()
    render(
      <InRow onRow={onRow}>
        <QueueChip
          queue={fakeWorkQueue(() => vi.fn())}
          entry={FAKE_QUEUE_B}
          startable
          onOpenQueue={onOpenQueue}
        />
      </InRow>,
    )
    const chip = screen.getByRole('button', { name: 'Queue #2' })
    fireEvent.keyDown(chip, { key: 'Enter' })
    fireEvent.click(chip)
    expect(onOpenQueue).toHaveBeenCalledWith('story:tools/b')
    expect(onRow).not.toHaveBeenCalled()
  })

  it('offers + Queue for work that could start, adding it without reaching the row', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    const onRow = vi.fn()
    render(
      <InRow onRow={onRow}>
        <QueueChip queue={queue} entry={FAKE_QUEUE_D} startable onOpenQueue={vi.fn()} />
      </InRow>,
    )
    const add = screen.getByRole('button', { name: '+ Queue' })
    expect(add.getAttribute('title')).toBe('Add to the queue')
    fireEvent.keyDown(add, { key: 'Enter' })
    fireEvent.click(add)
    expect(queue.add).toHaveBeenCalledWith(FAKE_QUEUE_D)
    expect(onRow).not.toHaveBeenCalled()
  })

  it('shows its place at once after adding', () => {
    function Live() {
      const [entries, setEntries] = useState<WorkQueueEntry[]>([FAKE_QUEUE_A])
      const read: WorkQueueRead = {
        scope: { kind: 'project', projectId: 'tools' },
        entries,
        states: {},
        titles: {},
        wheres: {},
        candidates: [],
      }
      const view = useMemo(() => workQueueView(read), [entries])
      return (
        <QueueChip
          queue={{ view, add: (entry) => setEntries((now) => [...now, entry]) }}
          entry={FAKE_QUEUE_D}
          startable
          onOpenQueue={vi.fn()}
        />
      )
    }
    render(<Live />)
    fireEvent.click(screen.getByRole('button', { name: '+ Queue' }))
    expect(screen.getByRole('button', { name: 'Queue #2' })).toBeTruthy()
  })

  it('shows nothing for work done or running that is not queued, or before the queue is read', () => {
    const { container, rerender } = render(
      <QueueChip
        queue={fakeWorkQueue(() => vi.fn())}
        entry={FAKE_QUEUE_D}
        startable={false}
        onOpenQueue={vi.fn()}
      />,
    )
    expect(container.innerHTML).toBe('')
    rerender(
      <QueueChip
        queue={{ view: undefined, add: vi.fn() }}
        entry={FAKE_QUEUE_B}
        startable
        onOpenQueue={vi.fn()}
      />,
    )
    expect(container.innerHTML).toBe('')
  })
})
