/**
 * Why the app of a run's test did not open, by run: said by the chat its page was to open beside,
 * shown on the sign-off the person came from. A service: one for the app.
 */
export class TestAppRefusals {
  private readonly _byRun = new Map<string, string>()
  private readonly _listeners = new Set<() => void>()

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  of = (runId: string): string | undefined => this._byRun.get(runId)

  set(runId: string, error: string): void {
    this._byRun.set(runId, error)
    this._tell()
  }

  clear(runId: string): void {
    if (this._byRun.delete(runId)) this._tell()
  }

  private _tell(): void {
    for (const listener of this._listeners) listener()
  }
}

export const testAppRefusals = new TestAppRefusals()
