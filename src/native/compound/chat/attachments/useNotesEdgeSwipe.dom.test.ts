import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { attachmentPanResponders, type AttachmentPanConfig } from './attachmentTestMocks'
import { useNotesEdgeSwipe } from './useNotesEdgeSwipe'

vi.mock(
  'react-native',
  async () => (await import('./attachmentTestMocks')).attachmentReactNativeMock,
)

afterEach(() => {
  attachmentPanResponders.length = 0
})

const WIDTH = 400

function laidOut(enabled = true) {
  const reveal = vi.fn()
  const hook = renderHook(({ on }) => useNotesEdgeSwipe(reveal, on), {
    initialProps: { on: enabled },
  })
  act(() => hook.result.current.onLayout({ nativeEvent: { layout: { width: WIDTH } } }))
  const config = attachmentPanResponders.at(-1) as AttachmentPanConfig
  return { reveal, hook, config }
}

describe('useNotesEdgeSwipe', () => {
  it('never takes a touch as it starts: a tap goes to what is under it (a tick, a line, a flag)', () => {
    const { config } = laidOut()
    expect(config.onStartShouldSetPanResponder?.() ?? false).toBe(false)
    expect(config.onMoveShouldSetPanResponder).toBeUndefined()
  })

  it('takes a move only when it starts at the right edge and goes left more than down', () => {
    const { config } = laidOut()
    const claims = config.onMoveShouldSetPanResponderCapture!
    expect(claims(null, { x0: WIDTH - 10, dx: -14, dy: 2 })).toBe(true)
    expect(claims(null, { x0: WIDTH - 10, dx: -4, dy: 0 })).toBe(false)
    expect(claims(null, { x0: WIDTH - 10, dx: -14, dy: 30 })).toBe(false)
    expect(claims(null, { x0: WIDTH - 10, dx: 14, dy: 0 })).toBe(false)
    expect(claims(null, { x0: WIDTH / 2, dx: -40, dy: 0 })).toBe(false)
  })

  it('opens the notes once the swipe went far enough left', () => {
    const { config, reveal } = laidOut()
    config.onPanResponderRelease?.(null, { x0: WIDTH - 10, dx: -20, dy: 0 })
    expect(reveal).not.toHaveBeenCalled()
    config.onPanResponderRelease?.(null, { x0: WIDTH - 10, dx: -60, dy: 0 })
    expect(reveal).toHaveBeenCalledTimes(1)
  })

  it('takes nothing while switched off: the panel is out, or a drag marks the file', () => {
    const { config, hook } = laidOut(false)
    const claims = config.onMoveShouldSetPanResponderCapture!
    expect(claims(null, { x0: WIDTH - 10, dx: -30, dy: 0 })).toBe(false)
    hook.rerender({ on: true })
    expect(claims(null, { x0: WIDTH - 10, dx: -30, dy: 0 })).toBe(true)
  })

  it('takes nothing before it is laid out', () => {
    renderHook(() => useNotesEdgeSwipe(vi.fn(), true))
    const claims = attachmentPanResponders.at(-1)!.onMoveShouldSetPanResponderCapture!
    expect(claims(null, { x0: 390, dx: -30, dy: 0 })).toBe(false)
  })
})
