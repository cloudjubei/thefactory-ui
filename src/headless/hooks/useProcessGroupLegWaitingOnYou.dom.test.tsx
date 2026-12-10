import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useProcessGroupLegWaitingOnYou } from './useProcessGroupLegWaitingOnYou'

const MIN = 60_000
const PARKED_AT = 1_765_000_000_000

const parked = { status: 'parked' as const, park: { parkedAt: PARKED_AT } }
const needsYou = { status: 'needs-you' as const }

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(PARKED_AT + 5 * MIN)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useProcessGroupLegWaitingOnYou', () => {
  it('keeps counting while the leg waits, though the group clock has stopped', () => {
    const frozen = PARKED_AT + 5 * MIN
    const { result } = renderHook(() => useProcessGroupLegWaitingOnYou(needsYou, parked, frozen))
    expect(result.current).toBe('Waiting on you · 5m')
    act(() => {
      vi.advanceTimersByTime(2 * 60 * MIN)
    })
    expect(result.current).toBe('Waiting on you · 2h')
  })

  it('reads the later of the group clock and its own', () => {
    const ahead = PARKED_AT + 40 * MIN
    const { result } = renderHook(() => useProcessGroupLegWaitingOnYou(needsYou, parked, ahead))
    expect(result.current).toBe('Waiting on you · 40m')
  })

  it('reads nothing, and does not tick, for a leg that is not waiting on the person', () => {
    const { result } = renderHook(() =>
      useProcessGroupLegWaitingOnYou({ status: 'running' }, parked, PARKED_AT),
    )
    expect(result.current).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('reads nothing, and does not tick, until its run is read as parked', () => {
    type Run = typeof parked | { status: 'running' } | undefined
    const { result, rerender } = renderHook(
      ({ run }: { run: Run }) => useProcessGroupLegWaitingOnYou(needsYou, run, PARKED_AT),
      { initialProps: { run: undefined as Run } },
    )
    expect(result.current).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
    rerender({ run: { status: 'running' } })
    expect(result.current).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
    rerender({ run: parked })
    expect(result.current).toBe('Waiting on you · 5m')
    expect(vi.getTimerCount()).toBe(1)
  })
})
