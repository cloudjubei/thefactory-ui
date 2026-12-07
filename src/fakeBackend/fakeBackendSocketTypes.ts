/** One event the fake sends its clients, as the real backend's socket frames it. */
export interface FakeSocketEvent {
  event: string
  data: unknown
}

/** A message a client sent the fake over the socket. */
export type FakeSocketMessage = Record<string, unknown>
