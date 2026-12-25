import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useStopState } from './useStopState'

describe('useStopState', () => {
  const at = () =>
    renderHook(({ stop }) => useStopState(stop, 'closed'), { initialProps: { stop: 'a' } })

  it('holds a value for its stop, and starts over at another, also when the first comes back', () => {
    const { result, rerender } = at()
    act(() => result.current[1]('open'))
    rerender({ stop: 'a' })
    expect(result.current[0]).toBe('open')
    rerender({ stop: 'b' })
    expect(result.current[0]).toBe('closed')
    rerender({ stop: 'a' })
    expect(result.current[0]).toBe('closed')
  })

  it('takes no value set for a stop that went', () => {
    const { result, rerender } = at()
    const late = result.current[1]
    rerender({ stop: 'b' })
    act(() => late('open'))
    expect(result.current[0]).toBe('closed')
    rerender({ stop: 'a' })
    act(() => late('open'))
    expect(result.current[0]).toBe('closed')
  })
})
