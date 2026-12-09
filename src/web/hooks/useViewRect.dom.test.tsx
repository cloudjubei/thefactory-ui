import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useViewRect } from './useViewRect'

let resized: (() => void) | undefined

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resized = callback
      }
      observe() {}
      disconnect() {
        resized = undefined
      }
    },
  )
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function boxed(box: { left: number; top: number; width: number; height: number }) {
  const element = document.createElement('div')
  element.getBoundingClientRect = () => box as DOMRect
  return { element, box }
}

describe('useViewRect', () => {
  it('follows where an element sits in the window as it resizes, scrolls or the window does', () => {
    const { element, box } = boxed({ left: 200, top: 48, width: 900, height: 600 })
    const { result } = renderHook(() => useViewRect(element))
    expect(result.current).toEqual({ x: 200, y: 48, width: 900, height: 600 })
    box.top = 60
    act(() => resized?.())
    expect(result.current?.y).toBe(60)
    box.left = 0
    act(() => window.dispatchEvent(new Event('resize')))
    expect(result.current?.x).toBe(0)
    box.height = 10
    act(() => document.dispatchEvent(new Event('scroll')))
    expect(result.current?.height).toBe(10)
  })

  it('has no place without an element, and lets go when it leaves', () => {
    const { result, rerender } = renderHook(({ element }) => useViewRect(element), {
      initialProps: {
        element: boxed({ left: 0, top: 0, width: 1, height: 1 }).element as Element | null,
      },
    })
    rerender({ element: null })
    expect(result.current).toBeNull()
    expect(resized).toBeUndefined()
  })
})
