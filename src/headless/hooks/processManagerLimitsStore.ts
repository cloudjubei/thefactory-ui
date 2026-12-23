import type { ProcessDecisionClient, ProcessManagerLimits } from 'thefactory-tools/types'

import { extractErrorMessage } from '../api/errorMessage'
import { raiseGroupRunManagerLimits, raiseRunManagerLimits } from '../api/processManagerLimitsApi'
import { PROCESS_MANAGER_LIMITS_COPY } from '../utils/processManagerRaiseConstants'
import type {
  ProcessManagerLimitsState,
  ProcessManagerLimitsTarget,
} from '../utils/processManagerRaiseTypes'

const EMPTY: ProcessManagerLimitsState = { raised: {}, applying: false, error: null }

/**
 * A run's or a group run's manager limits raised on its page: shown raised at once, put back
 * with why when the host refuses. One raise at a time; nothing is sent when
 * no limit changed.
 */
export class ProcessManagerLimitsStore {
  private _state: ProcessManagerLimitsState = EMPTY
  private readonly _listeners = new Set<() => void>()
  private readonly _target: ProcessManagerLimitsTarget
  private readonly _client: () => ProcessDecisionClient

  constructor(target: ProcessManagerLimitsTarget, client: () => ProcessDecisionClient) {
    this._target = target
    this._client = client
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): ProcessManagerLimitsState => this._state

  private _set(patch: Partial<ProcessManagerLimitsState>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  clearError = (): void => {
    if (this._state.error !== null) this._set({ error: null })
  }

  apply = async (
    limits: Partial<ProcessManagerLimits>,
    alsoForNewRuns: boolean,
  ): Promise<boolean> => {
    if (this._state.applying || Object.keys(limits).length === 0) return false
    const was = this._state.raised
    this._set({ raised: { ...was, ...limits }, applying: true, error: null })
    try {
      const body = {
        limits,
        ...(alsoForNewRuns ? { alsoForNewRuns } : {}),
        decidedVia: this._client(),
      }
      await (this._target.kind === 'run'
        ? raiseRunManagerLimits(this._target.runId, body)
        : raiseGroupRunManagerLimits(this._target.groupRunId, body))
      this._set({ applying: false })
      return true
    } catch (err) {
      this._set({
        raised: was,
        applying: false,
        error: extractErrorMessage(err, PROCESS_MANAGER_LIMITS_COPY.failed),
      })
      return false
    }
  }
}
