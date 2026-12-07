import type { FakeSocketEvent, FakeSocketMessage } from './fakeBackendSocketTypes'

/**
 * The fake's side of the app socket, between the parts that fake something live and the
 * connected clients: what a part emits goes to every client, what a client sends comes back to
 * every part that listens.
 */
export class FakeBackendSocket {
  private readonly _senders = new Set<(event: FakeSocketEvent) => void>()
  private readonly _handlers = new Set<(message: FakeSocketMessage) => void>()

  emit(event: string, data: unknown): void {
    for (const send of this._senders) send({ event, data })
  }

  /** The server's way to its clients; the returned function stops it. */
  onSend(send: (event: FakeSocketEvent) => void): () => void {
    this._senders.add(send)
    return () => this._senders.delete(send)
  }

  /** A text a client sent; only a JSON object goes on. */
  receive(text: string): void {
    let message: unknown
    try {
      message = JSON.parse(text)
    } catch {
      return
    }
    if (!message || typeof message !== 'object' || Array.isArray(message)) return
    for (const handle of this._handlers) handle(message as FakeSocketMessage)
  }

  onMessage(handle: (message: FakeSocketMessage) => void): () => void {
    this._handlers.add(handle)
    return () => this._handlers.delete(handle)
  }
}
