import { describe, expect, it, vi } from 'vitest'
import { FakeBackendSocket } from './FakeBackendSocket'

describe('FakeBackendSocket', () => {
  it('hands each event to every client listening, as the real socket sends it', () => {
    const socket = new FakeBackendSocket()
    const first = vi.fn()
    const second = vi.fn()
    socket.onSend(first)
    socket.onSend(second)
    socket.emit('remoteBrowser:frame', { sessionId: 's1' })
    expect(first).toHaveBeenCalledWith({ event: 'remoteBrowser:frame', data: { sessionId: 's1' } })
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('stops handing events to a listener that left', () => {
    const socket = new FakeBackendSocket()
    const listener = vi.fn()
    socket.onSend(listener)()
    socket.emit('remoteBrowser:ended', {})
    expect(listener).not.toHaveBeenCalled()
  })

  it('hands what a client sent, read as JSON, to each handler', () => {
    const socket = new FakeBackendSocket()
    const handler = vi.fn()
    socket.onMessage(handler)
    socket.receive('{"type":"remoteBrowser:watch","sessionId":"s1"}')
    expect(handler).toHaveBeenCalledWith({ type: 'remoteBrowser:watch', sessionId: 's1' })
  })

  it('drops what a client sent that is not a JSON object', () => {
    const socket = new FakeBackendSocket()
    const handler = vi.fn()
    socket.onMessage(handler)
    socket.receive('not json')
    socket.receive('"text"')
    socket.receive('null')
    expect(handler).not.toHaveBeenCalled()
  })

  it('stops handing messages to a handler that left', () => {
    const socket = new FakeBackendSocket()
    const handler = vi.fn()
    socket.onMessage(handler)()
    socket.receive('{"type":"x"}')
    expect(handler).not.toHaveBeenCalled()
  })
})
