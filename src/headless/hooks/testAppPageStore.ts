import { extractErrorMessage } from '../api/errorMessage'
import { openTestAppPage } from '../api/testSessionApi'
import type { TestAppPageState } from '../utils/testAppPageTypes'
import { TEST_SESSION_COPY } from '../utils/testSessionViewConstants'
import { testAppRefusals } from './testAppRefusals'
import type { TestSessionStore } from './testSessionStore'

const OPENING: TestAppPageState = { phase: 'opening', reached: false, stopping: false }

/**
 * The app of one run's test as a page beside a chat: opened as it starts, said to have stopped once
 * the test is, and opened again once the test runs again — started here or anywhere. When it does
 * not open, why is kept for the sign-off (`testAppRefusals`).
 */
export class TestAppPageStore {
  private _state: TestAppPageState = OPENING
  private _asked = 0
  private _awaiting = false
  private _off: (() => void) | undefined
  private readonly _listeners = new Set<() => void>()
  private readonly _runId: string
  private readonly _sessions: TestSessionStore

  constructor(runId: string, sessions: TestSessionStore) {
    this._runId = runId
    this._sessions = sessions
  }

  subscribe = (listener: () => void): (() => void) => {
    this._listeners.add(listener)
    return () => this._listeners.delete(listener)
  }

  getState = (): TestAppPageState => this._state

  start(): void {
    this._off = this._sessions.subscribe(() => this._onSession())
    void this._open()
  }

  stop(): void {
    this._asked++
    this._off?.()
    this._off = undefined
  }

  /** The page's first picture is here. */
  noteReached(): void {
    if (this._state.phase === 'open' && !this._state.reached) this._set({ reached: true })
  }

  /** Start the test again, on the usual agent; its page opens once it runs. */
  restart = async (): Promise<void> => {
    if (this._state.phase !== 'stopped' || this._state.stopping) return
    this._awaiting = true
    this._set({ ...OPENING })
    if (!(await this._sessions.start()) && this._awaiting)
      this._refuse(this._sessions.getState().error)
  }

  private _set(patch: Partial<TestAppPageState>): void {
    this._state = { ...this._state, ...patch }
    for (const listener of this._listeners) listener()
  }

  private _refuse(error: string | undefined): void {
    this._awaiting = false
    testAppRefusals.set(this._runId, error ?? TEST_SESSION_COPY.openFailed)
    this._set({ phase: 'refused' })
  }

  private async _open(): Promise<void> {
    const asked = ++this._asked
    this._awaiting = false
    this._set({ ...OPENING })
    try {
      const page = await openTestAppPage(this._runId)
      if (asked !== this._asked) return
      testAppRefusals.clear(this._runId)
      this._set({ phase: 'open', page })
      this._onSession()
    } catch (err) {
      if (asked === this._asked)
        this._refuse(extractErrorMessage(err, TEST_SESSION_COPY.openFailed))
    }
  }

  private _onSession(): void {
    const { view, pending, error } = this._sessions.getState()
    const session = view?.session
    if (!session || pending) return
    const { status } = session
    const projectId = session.parts.find((part) => part.url === session.url)?.project
    if (projectId && projectId !== this._state.projectId) this._set({ projectId })
    const down = status === 'stopping' || status === 'stopped' || status === 'failed'
    const { phase } = this._state
    if (this._awaiting) {
      if (status === 'running') void this._open()
      else if (down) this._refuse(error ?? session.problem)
    } else if (phase === 'open' && down) {
      this._set({ phase: 'stopped', stopping: status === 'stopping' })
    } else if (phase === 'stopped') {
      if (status === 'running') void this._open()
      else if (status === 'starting') {
        this._awaiting = true
        this._set({ ...OPENING })
      } else if (this._state.stopping !== (status === 'stopping'))
        this._set({ stopping: status === 'stopping' })
    }
  }
}
