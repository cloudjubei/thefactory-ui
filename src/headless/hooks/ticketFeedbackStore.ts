import type { ProcessDecisionClient } from 'thefactory-tools/types'
import { extractErrorMessage } from '../api/errorMessage'
import { askForTicketFeedbackChanges, readTicketFeedback } from '../api/ticketFeedbackApi'
import { TICKET_FEEDBACK_COPY } from '../utils/ticketFeedbackConstants'
import type {
  TicketFeedbackAsk,
  TicketFeedbackAskOptions,
  TicketFeedbackState,
} from '../utils/ticketFeedbackTypes'

const EMPTY: TicketFeedbackState = { data: undefined, readError: null, asks: {} }

/**
 * A group run's ticket feedback: read, and "Ask for changes" per item. An ask
 * shows sent at once and rolls back with why on a refusal; a repeat press
 * while it goes is the same press, and a press once sent sends nothing.
 */
export class TicketFeedbackStore {
  private _state: TicketFeedbackState = EMPTY
  private _reading: Promise<void> | undefined
  private readonly _asking = new Map<string, Promise<boolean>>()
  private readonly _listeners = new Set<() => void>()
  private readonly _groupRunId: string
  private readonly _client: () => ProcessDecisionClient

  constructor(groupRunId: string, client: () => ProcessDecisionClient) {
    this._groupRunId = groupRunId
    this._client = client
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): TicketFeedbackState => this._state

  private _set(patch: Partial<TicketFeedbackState>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  private _setAsk(itemId: string, ask: TicketFeedbackAsk): void {
    this._set({ asks: { ...this._state.asks, [itemId]: ask } })
  }

  refresh = (): Promise<void> => {
    this._reading ??= readTicketFeedback(this._groupRunId)
      .then(
        (data) => this._set({ data, readError: null }),
        (err: unknown) =>
          this._set({ readError: extractErrorMessage(err, TICKET_FEEDBACK_COPY.readFailed) }),
      )
      .finally(() => {
        this._reading = undefined
      })
    return this._reading
  }

  askForChanges = (itemId: string, options: TicketFeedbackAskOptions): Promise<boolean> => {
    if (this._state.asks[itemId]?.status === 'sent') return Promise.resolve(true)
    const going = this._asking.get(itemId)
    if (going) return going
    const sending = this._send(itemId, options).finally(() => this._asking.delete(itemId))
    this._asking.set(itemId, sending)
    return sending
  }

  private async _send(itemId: string, { legId, note }: TicketFeedbackAskOptions): Promise<boolean> {
    this._setAsk(itemId, { status: 'sending' })
    const trimmed = note?.trim()
    try {
      await askForTicketFeedbackChanges(this._groupRunId, {
        itemId,
        ...(legId ? { legId } : {}),
        ...(trimmed ? { note: trimmed } : {}),
        decidedVia: this._client(),
      })
      this._setAsk(itemId, { status: 'sent' })
      return true
    } catch (err) {
      this._setAsk(itemId, {
        status: 'failed',
        error: extractErrorMessage(err, TICKET_FEEDBACK_COPY.failed),
      })
      return false
    }
  }
}
