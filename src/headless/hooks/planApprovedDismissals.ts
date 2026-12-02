/**
 * The approved lines the person dismissed, by key, for the session: a
 * dismissal hides the line at once everywhere it shows, and a second press is
 * the same one.
 */
export class PlanApprovedDismissals {
  private readonly _dismissed = new Set<string>()
  private readonly _listeners = new Set<() => void>()

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  isDismissed = (key: string): boolean => this._dismissed.has(key)

  dismiss = (key: string): void => {
    if (this._dismissed.has(key)) return
    this._dismissed.add(key)
    for (const listener of this._listeners) listener()
  }
}
