import { describe, expect, it, vi } from 'vitest'
import { RecordingTaps } from './RecordingTaps'

describe('RecordingTaps', () => {
  it('hands each tap to every listener while it listens', () => {
    const taps = new RecordingTaps()
    const first = vi.fn()
    const second = vi.fn()
    const stopFirst = taps.listen(first)
    taps.listen(second)
    taps.emit({ kind: 'render', at: 1, message: 'boom' })
    stopFirst()
    taps.emit({ kind: 'render', at: 2, message: 'again' })
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(2)
  })

  it('says whether anyone listens, so a tap costs nothing when no one does', () => {
    const taps = new RecordingTaps()
    expect(taps.listening()).toBe(false)
    const stop = taps.listen(() => {})
    expect(taps.listening()).toBe(true)
    stop()
    expect(taps.listening()).toBe(false)
  })

  it('keeps quiet about requests to a muted address until released', () => {
    const taps = new RecordingTaps()
    const listener = vi.fn()
    taps.listen(listener)
    const release = taps.mute('/api/v1/chat-recordings')
    taps.emit({ kind: 'http', at: 1, url: '/api/v1/chat-recordings?context=x' })
    taps.emit({ kind: 'http', at: 1, url: '/api/v1/chats' })
    release()
    taps.emit({ kind: 'http', at: 2, url: '/api/v1/chat-recordings?context=y' })
    expect(listener.mock.calls.map(([tap]) => tap.url)).toEqual([
      '/api/v1/chats',
      '/api/v1/chat-recordings?context=y',
    ])
  })

  it('keeps a muted address muted while another mute of it holds', () => {
    const taps = new RecordingTaps()
    const listener = vi.fn()
    taps.listen(listener)
    const one = taps.mute('/up')
    const two = taps.mute('/up')
    one()
    taps.emit({ kind: 'http', at: 1, url: '/up' })
    two()
    taps.emit({ kind: 'http', at: 2, url: '/up' })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('keeps one listener throwing from stopping the others', () => {
    const taps = new RecordingTaps()
    const after = vi.fn()
    taps.listen(() => {
      throw new Error('bad listener')
    })
    taps.listen(after)
    taps.emit({ kind: 'ws', at: 1, url: 'ws://h/ws', direction: 'in', size: 2 })
    expect(after).toHaveBeenCalled()
  })
})
