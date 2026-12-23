import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PLAN_WINDOW_CLOCK_MAX_DELAY_MS } from '../utils/planWindowUsageConstants'
import type { PlanWindowUsage } from '../utils/planWindowUsageTypes'
import { usePlanWindowClock } from './usePlanWindowClock'

const T0 = Date.parse('2026-12-17T08:00:00Z')
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(T0)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('usePlanWindowClock', () => {
  it('reads the clock again the moment the earliest window ahead resets, then stops after the last', () => {
    const windows = [
      { resetsAt: T0 + 5 * MINUTE },
      { resetsAt: T0 - HOUR },
      { resetsAt: T0 + MINUTE },
    ]
    const { result } = renderHook(() => usePlanWindowClock(windows))
    expect(result.current).toBe(T0)
    act(() => {
      vi.advanceTimersByTime(MINUTE - 1)
    })
    expect(result.current).toBe(T0)
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe(T0 + MINUTE)
    act(() => {
      vi.advanceTimersByTime(4 * MINUTE)
    })
    expect(result.current).toBe(T0 + 5 * MINUTE)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('reads the clock afresh on every render', () => {
    const { result, rerender } = renderHook(() => usePlanWindowClock([{ resetsAt: T0 + HOUR }]))
    vi.setSystemTime(T0 + 10_000)
    rerender()
    expect(result.current).toBe(T0 + 10_000)
  })

  it('holds a reset further off than a timer keeps to the longest timer, and sets the next', () => {
    const { result } = renderHook(() => usePlanWindowClock([{ resetsAt: T0 + 30 * DAY }]))
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe(T0)
    act(() => {
      vi.advanceTimersByTime(PLAN_WINDOW_CLOCK_MAX_DELAY_MS - 1)
    })
    expect(result.current).toBe(T0 + PLAN_WINDOW_CLOCK_MAX_DELAY_MS)
    expect(vi.getTimerCount()).toBe(1)
  })

  it('moves its one timer to the new earliest reset when the windows change, and clears it on unmount', () => {
    const { result, rerender, unmount } = renderHook(
      ({ windows }: { windows: PlanWindowUsage[] }) => usePlanWindowClock(windows),
      { initialProps: { windows: [{ resetsAt: T0 + HOUR }] } },
    )
    rerender({ windows: [{ resetsAt: T0 + HOUR }, { resetsAt: T0 + MINUTE }] })
    expect(vi.getTimerCount()).toBe(1)
    act(() => {
      vi.advanceTimersByTime(MINUTE)
    })
    expect(result.current).toBe(T0 + MINUTE)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('keeps a fixed clock and sets no timer', () => {
    const { result } = renderHook(() => usePlanWindowClock([{ resetsAt: T0 + MINUTE }], 42))
    expect(result.current).toBe(42)
    expect(vi.getTimerCount()).toBe(0)
  })
})
