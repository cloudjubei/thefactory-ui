import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import type ReconnectingWebSocket from 'reconnecting-websocket'
import { WsClient, type WsConnectionState } from './WsClient'
import { recordingTaps } from './RecordingTaps'
import type { RecordingTap } from '../utils/recorderTypes'

/**
 * reconnecting-websocket is mocked so tests don't open real sockets. The mock
 * mirrors the surface WsClient uses (addEventListener, close) and exposes
 * `fire()` so tests can drive messages and lifecycle events deterministically.
 */
type Listener = (ev: unknown) => void
type FakeSocket = {
  addEventListener: Mock
  close: Mock
  send: Mock
  fire: (event: string, payload: unknown) => void
}

const fakeSockets: FakeSocket[] = []

vi.mock('reconnecting-websocket', () => {
  return {
    default: class {
      private readonly listeners = new Map<string, Set<Listener>>()
      close = vi.fn()
      send = vi.fn()
      addEventListener: Mock

      constructor(_url: string | (() => string)) {
        this.addEventListener = vi.fn((event: string, listener: Listener) => {
          const set = this.listeners.get(event) ?? new Set<Listener>()
          set.add(listener)
          this.listeners.set(event, set)
        })
        fakeSockets.push({
          addEventListener: this.addEventListener,
          close: this.close,
          send: this.send,
          fire: (event: string, payload: unknown) => {
            this.listeners.get(event)?.forEach((l) => l(payload))
          },
        })
      }
    } as unknown as typeof ReconnectingWebSocket,
  }
})

describe('WsClient', () => {
  beforeEach(() => {
    fakeSockets.length = 0
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  function connect(token: string | null = 'tok'): {
    client: WsClient
    socket: FakeSocket
    states: WsConnectionState[]
  } {
    const states: WsConnectionState[] = []
    const client = new WsClient({
      baseUrl: 'http://api.test',
      getToken: () => token,
      onStateChange: (s) => states.push(s),
    })
    client.connect()
    const socket = fakeSockets.at(-1)!
    return { client, socket, states }
  }

  it('transitions idle → connecting → open on socket open', () => {
    const { states, socket } = connect()
    expect(states).toEqual(['connecting'])

    socket.fire('open', {})

    expect(states).toEqual(['connecting', 'open'])
  })

  it('transitions to closed when the socket closes', () => {
    const { states, socket } = connect()
    socket.fire('open', {})
    socket.fire('close', {})

    expect(states).toEqual(['connecting', 'open', 'closed'])
  })

  it('dispatches backend broadcast messages to subscribers by event name', () => {
    const { client, socket } = connect()
    const handler = vi.fn()
    client.on('projects:updated', handler)

    socket.fire('message', {
      data: JSON.stringify({
        event: 'projects:updated',
        data: { id: 'p1' },
        timestamp: 't',
      }),
    })

    expect(handler).toHaveBeenCalledWith({ id: 'p1' })
  })

  it('does not dispatch to handlers of other events', () => {
    const { client, socket } = connect()
    const handler = vi.fn()
    client.on('projects:updated', handler)

    socket.fire('message', {
      data: JSON.stringify({ event: 'chats:updated', data: {} }),
    })

    expect(handler).not.toHaveBeenCalled()
  })

  it('ignores lifecycle messages that lack an `event` field', () => {
    const { client, socket } = connect()
    const handler = vi.fn()
    client.on('anything', handler)

    socket.fire('message', {
      data: JSON.stringify({ type: 'connected', timestamp: 't' }),
    })

    expect(handler).not.toHaveBeenCalled()
  })

  it('silently ignores malformed JSON messages', () => {
    const { client, socket } = connect()
    const handler = vi.fn()
    client.on('x', handler)

    expect(() => socket.fire('message', { data: 'not-json{' })).not.toThrow()
    expect(handler).not.toHaveBeenCalled()
  })

  it('unsubscribe removes the handler and cleans up empty event sets', () => {
    const { client, socket } = connect()
    const handler = vi.fn()

    const off = client.on('projects:updated', handler)
    off()

    socket.fire('message', {
      data: JSON.stringify({ event: 'projects:updated', data: {} }),
    })

    expect(handler).not.toHaveBeenCalled()
  })

  it('closes the socket and returns to idle on disconnect', () => {
    const { client, socket, states } = connect()
    socket.fire('open', {})
    client.disconnect()

    expect(socket.close).toHaveBeenCalledTimes(1)
    expect(states.at(-1)).toBe('idle')
  })

  it('ignores a second connect() call while already connected', () => {
    const { client } = connect()
    client.connect()

    expect(fakeSockets).toHaveLength(1)
  })

  it('one throwing handler does not prevent other handlers from running', () => {
    const { client, socket } = connect()
    const bad = vi.fn(() => {
      throw new Error('boom')
    })
    const good = vi.fn()
    client.on('e', bad)
    client.on('e', good)

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    socket.fire('message', {
      data: JSON.stringify({ event: 'e', data: { ok: 1 } }),
    })

    expect(bad).toHaveBeenCalled()
    expect(good).toHaveBeenCalledWith({ ok: 1 })
    errSpy.mockRestore()
  })

  it('tells reconnect listeners when the socket opens again, not when it first opens', () => {
    const { client, socket } = connect()
    const reconnected = vi.fn()
    client.onReconnect(reconnected)

    socket.fire('open', {})
    expect(reconnected).not.toHaveBeenCalled()

    socket.fire('close', {})
    socket.fire('open', {})
    expect(reconnected).toHaveBeenCalledTimes(1)
  })

  it('tells reconnect listeners when a socket opens after a disconnect and a new connect', () => {
    const { client, socket } = connect()
    const reconnected = vi.fn()
    client.onReconnect(reconnected)
    socket.fire('open', {})
    client.disconnect()
    client.connect()

    fakeSockets.at(-1)!.fire('open', {})

    expect(reconnected).toHaveBeenCalledTimes(1)
  })

  it('stops telling a reconnect listener once it unsubscribes', () => {
    const { client, socket } = connect()
    const reconnected = vi.fn()
    const off = client.onReconnect(reconnected)
    socket.fire('open', {})
    off()

    socket.fire('open', {})

    expect(reconnected).not.toHaveBeenCalled()
  })

  it('tells every reconnect listener even when one throws', () => {
    const { client, socket } = connect()
    const good = vi.fn()
    client.onReconnect(() => {
      throw new Error('boom')
    })
    client.onReconnect(good)
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    socket.fire('open', {})

    socket.fire('open', {})

    expect(good).toHaveBeenCalledTimes(1)
    errSpy.mockRestore()
  })

  it('sends a message to the backend as JSON while the socket is open', () => {
    const { client, socket } = connect()
    socket.fire('open', {})

    const sent = client.send({ type: 'remoteBrowser:watch', projectId: 'p', sessionId: 's' })

    expect(sent).toBe(true)
    expect(socket.send).toHaveBeenCalledWith(
      JSON.stringify({ type: 'remoteBrowser:watch', projectId: 'p', sessionId: 's' }),
    )
  })

  it('sends nothing while the socket is not open', () => {
    const idle = new WsClient({ baseUrl: 'http://api.test', getToken: () => null })
    expect(idle.send({ type: 'x' })).toBe(false)

    const { client, socket } = connect()
    expect(client.send({ type: 'x' })).toBe(false)
    socket.fire('open', {})
    socket.fire('close', {})
    expect(client.send({ type: 'x' })).toBe(false)
    expect(socket.send).not.toHaveBeenCalled()
  })

  it('reports frames each way to a listening recorder, naming the socket without its token', () => {
    const { client, socket } = connect('secret-tok')
    socket.fire('open', {})
    const seen: RecordingTap[] = []
    const stop = recordingTaps.listen((tap) => seen.push(tap))
    try {
      socket.fire('message', { data: '{"event":"chats:updated","data":{}}' })
      client.send({ type: 'ping' })
    } finally {
      stop()
    }
    expect(seen).toEqual([
      {
        kind: 'ws',
        at: expect.any(Number),
        url: 'ws://api.test/ws',
        direction: 'in',
        size: 35,
        body: '{"event":"chats:updated","data":{}}',
      },
      {
        kind: 'ws',
        at: expect.any(Number),
        url: 'ws://api.test/ws',
        direction: 'out',
        size: 15,
        body: '{"type":"ping"}',
      },
    ])
  })

  it('reports no frames when no recorder listens', () => {
    const { client, socket } = connect()
    socket.fire('open', {})
    const emit = vi.spyOn(recordingTaps, 'emit')
    socket.fire('message', { data: '{"event":"x","data":1}' })
    client.send({ type: 'ping' })
    expect(emit).not.toHaveBeenCalled()
  })
})
