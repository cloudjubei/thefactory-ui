import type {
  ChatContext,
  GetProcessRunTestSessionResponse,
  OpenProcessRunTestSessionBrowserResponse,
} from '../headless/api/generated/types.gen'
import type { FakeBackendSocket } from './FakeBackendSocket'
import type { FakeRemoteBrowsers } from './FakeRemoteBrowsers'
import {
  FAKE_TEST_SESSION_EVENT,
  FAKE_TEST_SESSION_NOT_RUNNING,
  FAKE_TEST_SESSION_URL,
} from './fakeTestSessionConstants'

type View = GetProcessRunTestSessionResponse
type Session = NonNullable<View['session']>

/** A run as its test needs it: its id and the project it works in. */
export type FakeTestedRun = { id: string; projectId: string }

/** The chat a run's test opens beside: the run's own. */
export function fakeRunChat(run: FakeTestedRun): ChatContext {
  return { type: 'PROJECT_TOPIC', projectId: run.projectId, topicId: `process-run-${run.id}` }
}

/** That chat as the chats list keys it. */
export function fakeRunChatKey({ projectId, topicId }: ChatContext): string {
  return `/projects/${projectId}/topics/${topicId}`
}

/**
 * A run's test at its sign-off, faked: every run offers one, a start is up at once on the fake's
 * pricing page, a stop closes that page, and each change is told on the socket. One per route
 * table, so each fake server starts with none running.
 */
export class FakeTestSessions {
  private readonly _sessions = new Map<string, Session>()
  private readonly _socket: FakeBackendSocket
  private readonly _browsers: FakeRemoteBrowsers

  constructor(socket: FakeBackendSocket, browsers: FakeRemoteBrowsers) {
    this._socket = socket
    this._browsers = browsers
  }

  read(run: FakeTestedRun): View {
    const session = this._sessions.get(run.id)
    return { runId: run.id, key: run.id, offered: true, ...(session ? { session } : {}) }
  }

  start(run: FakeTestedRun): View {
    if (this._sessions.get(run.id)?.status === 'running') return this.read(run)
    return this._put(run, {
      key: run.id,
      runId: run.id,
      status: 'running',
      startedAt: Date.now(),
      url: FAKE_TEST_SESSION_URL,
      parts: [
        {
          role: 'web',
          project: run.projectId,
          url: FAKE_TEST_SESSION_URL,
          ref: 'HEAD',
          sha: '9a0b1c2d3e4f',
          fakeData: 'fake-backend',
        },
      ],
      terms: [],
      log: { lines: [], errors: 0, warnings: 0, feature: 0, read: 0 },
      proof: [],
    })
  }

  stop(run: FakeTestedRun): View {
    const session = this._sessions.get(run.id)
    if (!session) return this.read(run)
    const view = this._put(run, { ...session, status: 'stopped', stoppedAt: Date.now() })
    const context = JSON.stringify(fakeRunChat(run))
    for (const page of this._browsers.list(run.projectId, context) ?? [])
      if (page.url === FAKE_TEST_SESSION_URL)
        this._browsers.close(run.projectId, context, page.sessionId)
    return view
  }

  /** The page of a run's test beside its chat; why not while it does not run. */
  open(run: FakeTestedRun): OpenProcessRunTestSessionBrowserResponse | { refused: string } {
    if (this._sessions.get(run.id)?.status !== 'running')
      return { refused: FAKE_TEST_SESSION_NOT_RUNNING }
    const context = fakeRunChat(run)
    const session = this._browsers.open(run.projectId, JSON.stringify(context), {
      url: FAKE_TEST_SESSION_URL,
    })
    return session
      ? { session, context, projectId: run.projectId }
      : { refused: FAKE_TEST_SESSION_NOT_RUNNING }
  }

  private _put(run: FakeTestedRun, session: Session): View {
    this._sessions.set(run.id, session)
    this._socket.emit(FAKE_TEST_SESSION_EVENT, { key: run.id, session })
    return this.read(run)
  }
}
