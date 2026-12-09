import ReconnectingWebSocket from 'reconnecting-websocket'
import type { Options as RWSOptions } from 'reconnecting-websocket'
import { recordingTaps } from './RecordingTaps'
import { wsSocketUrlOf } from '../utils/recorderUtils'

export type WsEventHandler<T = unknown> = (data: T) => void

export type WsConnectionState = 'idle' | 'connecting' | 'open' | 'closed'

export interface WsClientOptions {
  baseUrl: string
  getToken: () => string | null
  onStateChange?: (state: WsConnectionState) => void
  rwsOptions?: RWSOptions
}

// Backend broadcast envelope, as emitted by `fastify.wsBroadcast`:
//   { event: string, data: unknown, timestamp: string }
// Lifecycle messages (`{ type: 'connected' | 'pong', timestamp }`) are ignored.
type BroadcastMessage = { event: string; data: unknown; timestamp?: string }

function isBroadcastMessage(v: unknown): v is BroadcastMessage {
  return typeof v === 'object' && v !== null && typeof (v as BroadcastMessage).event === 'string'
}

export class WsClient {
  private readonly baseUrl: string
  private readonly getToken: () => string | null
  private readonly onStateChange?: (state: WsConnectionState) => void
  private readonly rwsOptions?: RWSOptions

  private socket: ReconnectingWebSocket | null = null
  private state: WsConnectionState = 'idle'
  private readonly handlers = new Map<string, Set<WsEventHandler<unknown>>>()
  private readonly reconnectHandlers = new Set<() => void>()
  private hasOpened = false

  constructor(opts: WsClientOptions) {
    this.baseUrl = opts.baseUrl
    this.getToken = opts.getToken
    this.onStateChange = opts.onStateChange
    this.rwsOptions = opts.rwsOptions
  }

  connect(): void {
    if (this.socket) return
    this.setState('connecting')
    this.socket = new ReconnectingWebSocket(() => this.buildUrl(), [], this.rwsOptions)

    this.socket.addEventListener('open', () => this.onOpen())
    this.socket.addEventListener('close', () => this.setState('closed'))
    this.socket.addEventListener('message', (ev) => this.onMessage(ev))
    // Reconnection is handled by reconnecting-websocket; swallow error events
    // to avoid unhandled rejections surfacing in the console.
    this.socket.addEventListener('error', () => {})
  }

  disconnect(): void {
    if (!this.socket) return
    this.socket.close()
    this.socket = null
    this.setState('idle')
  }

  /** Subscribe to a server event by name. Returns an unsubscribe function. */
  on<T = unknown>(event: string, handler: WsEventHandler<T>): () => void {
    let set = this.handlers.get(event)
    if (!set) {
      set = new Set<WsEventHandler<unknown>>()
      this.handlers.set(event, set)
    }
    set.add(handler as WsEventHandler<unknown>)
    return () => {
      const s = this.handlers.get(event)
      if (!s) return
      s.delete(handler as WsEventHandler<unknown>)
      if (s.size === 0) this.handlers.delete(event)
    }
  }

  /**
   * Called each time the socket opens again after it had been open. What was
   * broadcast while it was down is lost, so a view kept current by events
   * re-reads its state here. Returns an unsubscribe function.
   */
  onReconnect(handler: () => void): () => void {
    this.reconnectHandlers.add(handler)
    return () => {
      this.reconnectHandlers.delete(handler)
    }
  }

  /**
   * Send a message to the backend on this socket, as JSON. Only while it is open: returns false
   * otherwise, and the caller sends it again from `onReconnect`.
   */
  send(message: object): boolean {
    if (!this.socket || this.state !== 'open') return false
    const frame = JSON.stringify(message)
    this.socket.send(frame)
    this.tapFrame('out', frame)
    return true
  }

  getState(): WsConnectionState {
    return this.state
  }

  private onOpen() {
    this.setState('open')
    const reopened = this.hasOpened
    this.hasOpened = true
    if (!reopened) return
    for (const h of this.reconnectHandlers) {
      try {
        h()
      } catch (err) {
        console.error('[WsClient] reconnect handler threw', err)
      }
    }
  }

  private tapFrame(direction: 'in' | 'out', frame: string) {
    if (!recordingTaps.listening()) return
    recordingTaps.emit({
      kind: 'ws',
      at: Date.now(),
      url: wsSocketUrlOf(this.baseUrl),
      direction,
      size: frame.length,
      body: frame,
    })
  }

  private onMessage(ev: MessageEvent) {
    const frame = String(ev.data)
    this.tapFrame('in', frame)
    let parsed: unknown
    try {
      parsed = JSON.parse(frame)
    } catch {
      return
    }
    if (!isBroadcastMessage(parsed)) return
    const set = this.handlers.get(parsed.event)
    if (!set) return
    for (const h of set) {
      try {
        h(parsed.data)
      } catch (err) {
        console.error(`[WsClient] handler for "${parsed.event}" threw`, err)
      }
    }
  }

  // Built lazily on each (re)connect so a freshly rotated token is picked up
  // without tearing down the socket.
  private buildUrl(): string {
    const token = this.getToken()
    const base = this.baseUrl.replace(/^http/, 'ws').replace(/\/+$/, '')
    const q = token ? `?token=${encodeURIComponent(token)}` : ''
    return `${base}/ws${q}`
  }

  private setState(next: WsConnectionState) {
    if (this.state === next) return
    this.state = next
    this.onStateChange?.(next)
  }
}
