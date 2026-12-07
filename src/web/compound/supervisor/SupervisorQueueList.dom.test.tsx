import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  FAKE_QUEUE_B,
  FAKE_QUEUE_C,
  FAKE_QUEUE_D,
  fakeWorkQueue,
} from '../../../headless/utils/testUtils/supervisorQueueFakes'
import SupervisorQueueList from './SupervisorQueueList'

afterEach(cleanup)

const row = (title: string) => screen.getByText(title).closest('[data-queue-row]') as HTMLElement

describe('SupervisorQueueList', () => {
  it('says in one line how the queue starts, and that it is empty', () => {
    render(<SupervisorQueueList queue={fakeWorkQueue(() => vi.fn(), true)} />)
    expect(
      screen.getByText('Starts in this order, when a slot is free and nothing blocks it.'),
    ).toBeTruthy()
    expect(screen.getByText(/Nothing queued/)).toBeTruthy()
  })

  it('shows each entry in order with its state, place and what it waits on', () => {
    render(<SupervisorQueueList queue={fakeWorkQueue(() => vi.fn())} />)
    expect(within(row('Alpha')).getByText('1')).toBeTruthy()
    expect(within(row('Alpha')).getByText('Running')).toBeTruthy()
    expect(within(row('Beta')).getByText('Next')).toBeTruthy()
    expect(within(row('Gamma')).getByText('Waiting on blockers')).toBeTruthy()
    expect(within(row('Gamma')).getByText('Waits on Login API')).toBeTruthy()
    expect(within(row('Alpha')).getByText('Tools')).toBeTruthy()
  })

  it('says planning is off for an entry that skips it', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    const view = queue.view!
    render(
      <SupervisorQueueList
        queue={{
          ...queue,
          view: { ...view, rows: [{ ...view.rows[0]!, skipsPlanning: true }] },
        }}
      />,
    )
    expect(within(row('Alpha')).getByText('Tools · No planning')).toBeTruthy()
  })

  it('opens an entry when its row is clicked', () => {
    const onOpen = vi.fn()
    render(<SupervisorQueueList queue={fakeWorkQueue(() => vi.fn())} onOpen={onOpen} />)
    fireEvent.click(row('Beta'))
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ entry: FAKE_QUEUE_B }))
  })

  it('moves and removes without opening the row, and offers no move past either end', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    const onOpen = vi.fn()
    render(<SupervisorQueueList queue={queue} onOpen={onOpen} />)
    fireEvent.click(within(row('Beta')).getByRole('button', { name: 'Move up' }))
    fireEvent.click(within(row('Beta')).getByRole('button', { name: 'Move down' }))
    fireEvent.click(within(row('Gamma')).getByRole('button', { name: 'Remove' }))
    expect(queue.moveUp).toHaveBeenCalledWith(FAKE_QUEUE_B)
    expect(queue.moveDown).toHaveBeenCalledWith(FAKE_QUEUE_B)
    expect(queue.remove).toHaveBeenCalledWith(FAKE_QUEUE_C)
    expect(onOpen).not.toHaveBeenCalled()
    const up = within(row('Alpha')).getByRole('button', { name: 'Move up' }) as HTMLButtonElement
    const down = within(row('Gamma')).getByRole('button', {
      name: 'Move down',
    }) as HTMLButtonElement
    expect(up.disabled).toBe(true)
    expect(down.disabled).toBe(true)
  })

  it('adds a story from the list Add opens, each named with its project', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    render(<SupervisorQueueList queue={queue} />)
    expect(screen.queryByText('Delta')).toBeNull()
    const add = screen.getByRole('button', { name: 'Add' })
    fireEvent.click(add)
    expect(add.getAttribute('aria-expanded')).toBe('true')
    const pick = screen.getByRole('group', { name: 'Story to queue' })
    expect(within(pick).getByText('Tools')).toBeTruthy()
    fireEvent.click(within(pick).getByRole('button', { name: /Delta/ }))
    expect(queue.add).toHaveBeenCalledWith(FAKE_QUEUE_D)
    expect(screen.queryByText('Delta')).toBeNull()
  })

  it('names a candidate with no place by its title alone', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    render(
      <SupervisorQueueList
        queue={{ ...queue, candidates: [{ entry: FAKE_QUEUE_D, title: 'Delta' }] }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    const pick = screen.getByRole('group', { name: 'Story to queue' })
    expect(within(pick).getByRole('button').textContent).toBe('Delta')
  })

  it('offers no Add when there is nothing to add', () => {
    render(<SupervisorQueueList queue={{ ...fakeWorkQueue(() => vi.fn()), candidates: [] }} />)
    expect(screen.queryByRole('button', { name: 'Add' })).toBeNull()
  })

  it('says when the cap is reached, and why the queue could not be read', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    render(
      <SupervisorQueueList
        queue={{
          ...queue,
          view: { ...queue.view!, capReached: true },
          error: 'The queue could not be read.',
        }}
      />,
    )
    expect(screen.getByText(/Cap reached/)).toBeTruthy()
    expect(screen.getByText('The queue could not be read.')).toBeTruthy()
  })

  it('outlines the highlighted entry and scrolls to it', () => {
    const scrollIntoView = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoView
    render(
      <SupervisorQueueList queue={fakeWorkQueue(() => vi.fn())} highlightKey="story:tools/b" />,
    )
    expect(row('Beta').getAttribute('data-highlighted')).toBe('true')
    expect(row('Alpha').getAttribute('data-highlighted')).toBeNull()
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
  })

  it('shows nothing of the rows before the queue is read', () => {
    render(<SupervisorQueueList queue={{ ...fakeWorkQueue(() => vi.fn()), view: undefined }} />)
    expect(screen.queryByText(/Nothing queued/)).toBeNull()
    expect(document.querySelector('[data-queue-row]')).toBeNull()
  })
})
