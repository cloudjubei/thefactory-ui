import type { ProcessDecisionClient } from 'thefactory-tools/types'

import { extractErrorMessage } from '../api/errorMessage'
import { askRunManagerOnce } from '../api/processManagerLimitsApi'
import { PARK_ANSWERS_COPY } from '../utils/processParkAnswersConstants'
import type { ProcessManagerAskOnceLocal } from '../utils/processManagerRaiseTypes'

const IDLE: ProcessManagerAskOnceLocal = { asking: false, error: null }

/**
 * Asking a run's manager once about the stop shown: asking from the click,
 * put back with why when the host refuses — the run stopped somewhere else
 * since, say — and settled once the run says where the ask
 * stands. One ask at a time.
 */
export class ProcessManagerAskOnceStore {
  private _state: ProcessManagerAskOnceLocal = IDLE
  private readonly _listeners = new Set<() => void>()
  private readonly _runId: string
  private readonly _parkedAt: number
  private readonly _client: () => ProcessDecisionClient

  constructor(runId: string, parkedAt: number, client: () => ProcessDecisionClient) {
    this._runId = runId
    this._parkedAt = parkedAt
    this._client = client
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): ProcessManagerAskOnceLocal => this._state

  private _set(next: ProcessManagerAskOnceLocal): void {
    this._state = next
    for (const listener of this._listeners) listener()
  }

  /** The run took the ask, or left the stop: nothing of it is held here any more. */
  settle = (): void => {
    if (this._state.asking || this._state.error !== null) this._set(IDLE)
  }

  ask = async (): Promise<boolean> => {
    if (this._state.asking) return false
    this._set({ asking: true, error: null })
    try {
      await askRunManagerOnce(this._runId, {
        decidedVia: this._client(),
        parkedAt: this._parkedAt,
      })
      return true
    } catch (err) {
      this._set({
        asking: false,
        error: extractErrorMessage(err, PARK_ANSWERS_COPY.askOnceFailed),
      })
      return false
    }
  }
}
