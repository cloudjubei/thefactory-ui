import { extractErrorMessage } from '../api/errorMessage'
import { publishProcessRunNow } from '../api/processDeliveryApi'
import { PROCESS_PUBLISH_NOW_COPY } from '../utils/processDeliveryConstants'
import type { ProcessPublishNowState } from '../utils/processDeliveryTypes'

/**
 * One run's Publish now: its work published as it stands, the run left at its
 * stop. The press shows at once; a refusal says why; pressing again while it
 * goes is the same press.
 */
export class ProcessPublishNowStore {
  private _state: ProcessPublishNowState = { phase: 'idle' }
  private _going: Promise<boolean> | undefined
  private readonly _listeners = new Set<() => void>()
  private readonly _runId: string

  constructor(runId: string) {
    this._runId = runId
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): ProcessPublishNowState => this._state

  /** Publish the run's work as it stands, at the stop it was shown at (`parkedAt`). Resolves `false` when refused, with why. */
  publish = (parkedAt?: number): Promise<boolean> => {
    this._going ??= this._publishNow(parkedAt).finally(() => {
      this._going = undefined
    })
    return this._going
  }

  private async _publishNow(parkedAt: number | undefined): Promise<boolean> {
    this._set({ phase: 'publishing' })
    try {
      await publishProcessRunNow(this._runId, parkedAt)
      this._set({ phase: 'sent' })
      return true
    } catch (err) {
      this._set({
        phase: 'refused',
        error: extractErrorMessage(err, PROCESS_PUBLISH_NOW_COPY.failed),
      })
      return false
    }
  }

  private _set(state: ProcessPublishNowState): void {
    this._state = state
    for (const listener of this._listeners) listener()
  }
}
