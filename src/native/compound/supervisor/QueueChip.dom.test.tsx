import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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
  FAKE_QUEUE_A,
  FAKE_QUEUE_B,
  FAKE_QUEUE_C,
  FAKE_QUEUE_D,
  fakeWorkQueue,
} from '../../../headless/utils/testUtils/supervisorQueueFakes'
import QueueChip from './QueueChip'

afterEach(cleanup)

describe('QueueChip (native)', () => {
  it('names a queued entry’s place and opens the queue on it, even while it runs', () => {
    const onOpenQueue = vi.fn()
    const queue = fakeWorkQueue(() => vi.fn())
    const { rerender } = render(
      <QueueChip queue={queue} entry={FAKE_QUEUE_B} startable onOpenQueue={onOpenQueue} />,
    )
    const chip = screen.getByRole('button', { name: 'Queue #2' })
    expect(chip.getAttribute('title')).toBe('Next · open the queue')
    fireEvent.click(chip)
    expect(onOpenQueue).toHaveBeenCalledWith('story:tools/b')
    rerender(<QueueChip queue={queue} entry={FAKE_QUEUE_C} startable onOpenQueue={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Queue #3' }).getAttribute('title')).toBe(
      'Waiting on blockers · open the queue',
    )
    rerender(
      <QueueChip queue={queue} entry={FAKE_QUEUE_A} startable={false} onOpenQueue={vi.fn()} />,
    )
    expect(screen.getByRole('button', { name: 'Queue #1' })).toBeTruthy()
  })

  it('adds work that could start, and the press never reaches the row', () => {
    const queue = fakeWorkQueue(() => vi.fn())
    const onRow = vi.fn()
    render(
      <div onClick={onRow}>
        <QueueChip queue={queue} entry={FAKE_QUEUE_D} startable onOpenQueue={vi.fn()} />
      </div>,
    )
    fireEvent.click(screen.getByRole('button', { name: '+ Queue' }))
    expect(queue.add).toHaveBeenCalledWith(FAKE_QUEUE_D)
    expect(onRow).not.toHaveBeenCalled()
  })

  it('shows nothing for work done or running that is not queued', () => {
    const { container } = render(
      <QueueChip
        queue={fakeWorkQueue(() => vi.fn())}
        entry={FAKE_QUEUE_D}
        startable={false}
        onOpenQueue={vi.fn()}
      />,
    )
    expect(container.innerHTML).toBe('')
  })
})
