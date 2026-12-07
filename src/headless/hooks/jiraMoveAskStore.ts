import type { TicketMoveAskState, TicketMoveStatus } from '../utils/ticketStatusMoveTypes'

const IDLE: TicketMoveAskState = { kind: 'idle' }
const LOADING: TicketMoveAskState = { kind: 'loading' }
const FAILED: TicketMoveAskState = { kind: 'failed' }

/**
 * Where each Jira status move's ask leads, by ask: the status the host read
 * beside it, read once on the first request and kept, as what was read beside
 * an ask never changes. A read that failed says so and is tried again on the
 * next request.
 */
export class JiraMoveAskStore {
  private readonly _states = new Map<string, TicketMoveAskState>()
  private readonly _listeners = new Set<() => void>()
  private readonly _read: (actionId: string) => Promise<TicketMoveStatus | undefined>

  constructor(read: (actionId: string) => Promise<TicketMoveStatus | undefined>) {
    this._read = read
  }

  getState = (actionId: string): TicketMoveAskState => this._states.get(actionId) ?? IDLE

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  /** Read where an ask's move leads unless it is read or being read. */
  request = (actionId: string): void => {
    const kind = this.getState(actionId).kind
    if (kind === 'loading' || kind === 'ready') return
    this._set(actionId, LOADING)
    this._read(actionId).then(
      (to) => this._set(actionId, to ? { kind: 'ready', to } : { kind: 'ready' }),
      () => this._set(actionId, FAILED),
    )
  }

  private _set(actionId: string, next: TicketMoveAskState): void {
    this._states.set(actionId, next)
    for (const listener of this._listeners) listener()
  }
}
