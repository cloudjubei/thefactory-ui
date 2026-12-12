import { extractErrorMessage } from '../api/errorMessage'
import {
  postTicketUpdate,
  readTicketUpdate,
  retryTicketUpdateInReviewMove,
} from '../api/ticketUpdateApi'
import type { ProcessDeliveryTarget } from '../utils/processDeliveryTypes'
import { TICKET_UPDATE_COPY } from '../utils/ticketUpdateConstants'
import type { TicketUpdateState } from '../utils/ticketUpdateTypes'

const EMPTY: TicketUpdateState = { data: undefined, readError: null, posting: false, error: null }

/**
 * One work's ticket update: read, and posted once. The post shows on its way
 * at once and rolls back with why on a refusal; a second press while it goes
 * is the same press, and a press once posted posts nothing.
 */
export class TicketUpdateStore {
  private _state: TicketUpdateState = EMPTY
  private _reading: Promise<void> | undefined
  private _posting: Promise<boolean> | undefined
  private _retryingMove: Promise<boolean> | undefined
  private readonly _listeners = new Set<() => void>()
  private readonly _target: ProcessDeliveryTarget

  constructor(target: ProcessDeliveryTarget) {
    this._target = target
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): TicketUpdateState => this._state

  private _set(patch: Partial<TicketUpdateState>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  refresh = (): Promise<void> => {
    this._reading ??= readTicketUpdate(this._target)
      .then(
        (data) => this._set({ data, readError: null }),
        (err: unknown) =>
          this._set({ readError: extractErrorMessage(err, TICKET_UPDATE_COPY.readFailed) }),
      )
      .finally(() => {
        this._reading = undefined
      })
    return this._reading
  }

  post = (): Promise<boolean> => {
    if (this._state.data?.posted) return Promise.resolve(true)
    this._posting ??= this._send().finally(() => {
      this._posting = undefined
    })
    return this._posting
  }

  /** Keep what the person typed as their own words. */
  setDraft = (text: string): void => {
    this._set({ draft: text })
  }

  /**
   * Post the person's own words — what they typed, else where they start
   * from — once confirmed. Resolves `false` when refused, the words kept.
   */
  postOwn = (): Promise<boolean> => {
    const { data, draft } = this._state
    if (!data) return Promise.resolve(false)
    if (data.posted) return Promise.resolve(true)
    const text = draft ?? data.edit?.text ?? ''
    this._posting ??= this._send(text).finally(() => {
      this._posting = undefined
    })
    return this._posting
  }

  /**
   * Try again the tickets' moves to in review the ticket tracker refused: on
   * its way at once, rolled back with why on a refusal; a second press while
   * it goes is the same press. Resolves `false` when refused or when no
   * refused move is offered again.
   */
  retryMove = (): Promise<boolean> => {
    if (!this._state.data?.posted?.inReviewMoves?.some((move) => move.canRetry)) {
      return Promise.resolve(false)
    }
    this._retryingMove ??= this._retryMove().finally(() => {
      this._retryingMove = undefined
    })
    return this._retryingMove
  }

  private async _retryMove(): Promise<boolean> {
    this._set({ retryingMove: true, moveError: null })
    try {
      const data = await retryTicketUpdateInReviewMove(this._target)
      this._set({ data, retryingMove: false })
      return true
    } catch (err) {
      this._set({
        retryingMove: false,
        moveError: extractErrorMessage(err, TICKET_UPDATE_COPY.moveFailed),
      })
      return false
    }
  }

  private async _send(text?: string): Promise<boolean> {
    this._set({ posting: true, error: null })
    try {
      const data = await postTicketUpdate(this._target, text)
      const { draft: _sent, ...kept } = this._state
      this._state = kept
      this._set({ data, posting: false })
      return true
    } catch (err) {
      this._set({ posting: false, error: extractErrorMessage(err, TICKET_UPDATE_COPY.failed) })
      return false
    }
  }
}
