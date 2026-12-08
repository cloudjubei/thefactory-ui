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

import {
  FAKE_QUEUE_B,
  FAKE_QUEUE_C,
  FAKE_QUEUE_D,
  fakeWorkQueue,
} from '../../../headless/utils/testUtils/supervisorQueueFakes'
import SupervisorQueueList from './SupervisorQueueList'

afterEach(cleanup)

describe('SupervisorQueueList (native)', () => {
  it('says how the queue starts, and that it is empty', () => {
    render(<SupervisorQueueList queue={fakeWorkQueue(() => vi.fn(), true)} />)
    expect(screen.getByText(/^Starts in this order/)).toBeTruthy()
    expect(screen.getByText(/Nothing queued/)).toBeTruthy()
  })

  it('shows each entry with its state and what it waits on, and opens it', () => {
    const onOpen = vi.fn()
    render(<SupervisorQueueList queue={fakeWorkQueue(() => vi.fn())} onOpen={onOpen} />)
    expect(screen.getByText('Running')).toBeTruthy()
    expect(screen.getByText('Next')).toBeTruthy()
    expect(screen.getByText('Waits on Login API')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Open Beta' }))
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ entry: FAKE_QUEUE_B }))
  })

  it('moves and removes, offering no move past either end', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    render(<SupervisorQueueList queue={queue} />)
    const ups = screen.getAllByRole('button', { name: 'Move up' }) as HTMLButtonElement[]
    const downs = screen.getAllByRole('button', { name: 'Move down' }) as HTMLButtonElement[]
    expect(ups[0]!.disabled).toBe(true)
    expect(downs[2]!.disabled).toBe(true)
    fireEvent.click(ups[1]!)
    fireEvent.click(downs[1]!)
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove' })[2]!)
    expect(queue.moveUp).toHaveBeenCalledWith(FAKE_QUEUE_B)
    expect(queue.moveDown).toHaveBeenCalledWith(FAKE_QUEUE_B)
    expect(queue.remove).toHaveBeenCalledWith(FAKE_QUEUE_C)
  })

  it('adds from the list Add opens, and offers no Add with nothing to add', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    const { rerender } = render(<SupervisorQueueList queue={queue} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('button', { name: 'Add' }).getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Queue Delta' }))
    expect(queue.add).toHaveBeenCalledWith(FAKE_QUEUE_D)
    expect(screen.queryByRole('button', { name: 'Queue Delta' })).toBeNull()
    rerender(<SupervisorQueueList queue={{ ...queue, candidates: [] }} />)
    expect(screen.queryByRole('button', { name: 'Add' })).toBeNull()
  })

  it('says when the cap is reached and why it could not be read; outlines the highlighted entry', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    render(
      <SupervisorQueueList
        queue={{
          ...queue,
          view: {
            ...queue.view!,
            capReached: true,
            rows: queue.view!.rows.map((r, i) => (i === 0 ? { ...r, skipsPlanning: true } : r)),
          },
          error: 'The queue could not be read.',
        }}
        highlightKey="story:tools/b"
      />,
    )
    expect(screen.getByText(/Cap reached/)).toBeTruthy()
    expect(screen.getByText('The queue could not be read.')).toBeTruthy()
    expect(screen.getByText('Tools · No planning')).toBeTruthy()
    expect(within(screen.getByTestId('queue-row-highlighted')).getByText('Beta')).toBeTruthy()
  })
})
