import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useDeferredAnswer } from './useDeferredAnswer'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useDeferredAnswer', () => {
  it('shows the answer at once and sends it once the window closes', () => {
    const send = vi.fn()
    const { result } = renderHook(() => useDeferredAnswer<string>(send, 1000))
    act(() => result.current.give('retry'))
    expect(result.current).toMatchObject({ given: 'retry', undoable: true })
    expect(send).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(1000))
    expect(send).toHaveBeenCalledWith('retry')
    expect(result.current).toMatchObject({ given: 'retry', undoable: false })
  })

  it('takes it back with Undo, sending nothing', () => {
    const send = vi.fn()
    const { result } = renderHook(() => useDeferredAnswer<string>(send, 1000))
    act(() => result.current.give('retry'))
    act(() => result.current.undo())
    act(() => vi.advanceTimersByTime(2000))
    expect(send).not.toHaveBeenCalled()
    expect(result.current.given).toBeUndefined()
  })

  it('sends only the last of two answers, and sends a given answer when it goes away', () => {
    const send = vi.fn()
    const { result, unmount } = renderHook(() => useDeferredAnswer<string>(send, 1000))
    act(() => result.current.give('retry'))
    act(() => vi.advanceTimersByTime(500))
    act(() => result.current.give('abandon'))
    act(() => vi.advanceTimersByTime(600))
    expect(send).not.toHaveBeenCalled()
    unmount()
    expect(send).toHaveBeenCalledTimes(1)
    expect(send).toHaveBeenCalledWith('abandon')
  })
})
