import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useBuildElapsed } from './useBuildElapsed'

const STARTED = '2026-12-23T18:00:00.000Z'
const at = (ms: number) => Date.parse(STARTED) + ms

beforeEach(() => vi.useFakeTimers({ now: at(58_000) }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useBuildElapsed', () => {
  it('counts every second the build runs', () => {
    const { result } = renderHook(() => useBuildElapsed(STARTED))
    expect(result.current).toBe('0:58')
    act(() => vi.advanceTimersByTime(1000))
    expect(result.current).toBe('0:59')
    act(() => vi.advanceTimersByTime(2000))
    expect(result.current).toBe('1:01')
  })

  it('stays on a fixed clock, with no timer', () => {
    const { result } = renderHook(() => useBuildElapsed(STARTED, at(42_000)))
    expect(result.current).toBe('0:42')
    expect(vi.getTimerCount()).toBe(0)
    act(() => vi.advanceTimersByTime(5000))
    expect(result.current).toBe('0:42')
  })

  it('stops its timer when it goes', () => {
    const { unmount } = renderHook(() => useBuildElapsed(STARTED))
    expect(vi.getTimerCount()).toBe(1)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
