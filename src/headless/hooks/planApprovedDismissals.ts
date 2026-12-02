import type { PlanApprovedDismissal } from '../utils/planApprovedTypes'

/**
 * The approved lines the person dismissed, by key: a dismissal hides the line
 * at once everywhere it shows, then is kept on its run by `send`; when it
 * cannot be kept the line shows again. A second press while it is hidden is
 * the same one.
 */
export class PlanApprovedDismissals {
  private readonly _dismissed = new Set<string>()
  private readonly _listeners = new Set<() => void>()
  private readonly _send: (dismissal: PlanApprovedDismissal) => Promise<void>

  constructor(send: (dismissal: PlanApprovedDismissal) => Promise<void>) {
    this._send = send
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  isDismissed = (key: string): boolean => this._dismissed.has(key)

  /** Hide the line and keep it hidden on its run; `false` when it could not be kept and shows again. */
  dismiss = async (dismissal: PlanApprovedDismissal): Promise<boolean> => {
    if (this._dismissed.has(dismissal.key)) return true
    this._dismissed.add(dismissal.key)
    this._notify()
    try {
      await this._send(dismissal)
      return true
    } catch {
      this._dismissed.delete(dismissal.key)
      this._notify()
      return false
    }
  }

  private _notify(): void {
    for (const listener of this._listeners) listener()
  }
}
