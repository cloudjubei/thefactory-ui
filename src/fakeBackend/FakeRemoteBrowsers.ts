import { randomUUID } from 'node:crypto'
import type {
  CloseRemoteBrowserSessionResponse,
  OpenRemoteBrowserSessionData,
  RemoteBrowserActionResult,
  RemoteBrowserNoteResult,
  RemoteBrowserSession,
} from '../headless/api/generated/types.gen'
import type { FakeBackendSocket } from './FakeBackendSocket'
import type { FakeSocketMessage } from './fakeBackendSocketTypes'
import {
  FAKE_BROWSER_AGENT_RUN_ID,
  FAKE_BROWSER_AGENT_STEP_MS,
  FAKE_BROWSER_EVENT,
  FAKE_BROWSER_PAGE_URL,
  FAKE_BROWSER_REFUSED,
  FAKE_BROWSER_SHARED_URL,
  FAKE_BROWSER_TITLE,
  FAKE_BROWSER_VIEWPORT,
} from './fakeRemoteBrowserConstants'
import { fakeAgentSteps, fakeBrowserElementAt, fakeBrowserFrame } from './fakeRemoteBrowserPage'
import type {
  FakeRemoteBrowserBox,
  FakeRemoteBrowserSession,
  FakeRemoteBrowserViewport,
} from './fakeRemoteBrowserTypes'

type OpenBody = OpenRemoteBrowserSessionData['body']

/** The chat a `context` query names, as one key whatever order its fields come in. */
function chatOf(raw: string | null): { key: string; type: unknown } | undefined {
  let context: unknown
  try {
    context = JSON.parse(raw ?? '')
  } catch {
    return undefined
  }
  if (!context || typeof context !== 'object' || Array.isArray(context)) return undefined
  const entries = Object.entries(context).sort(([a], [b]) => a.localeCompare(b))
  return { key: JSON.stringify(entries), type: (context as { type?: unknown }).type }
}

function described({
  viewport: _viewport,
  ...session
}: FakeRemoteBrowserSession): RemoteBrowserSession {
  return session
}

/**
 * The browsers beside the chats, faked: every page is one drawn pricing page, a pick hits what is
 * drawn there and a mark keeps the area. A story chat starts with its agent's browser already
 * shared. Frames go over the fake's socket to a client watching the browser, as the backend's do,
 * and while the agent's page is watched its agent goes round its steps on it, saying each.
 */
export class FakeRemoteBrowsers {
  private readonly _chats = new Map<string, FakeRemoteBrowserSession[]>()
  private readonly _watched = new Map<string, string>()
  private readonly _chatKeys = new Map<string, string>()
  private readonly _working = new Map<string, ReturnType<typeof setInterval>>()
  private readonly _socket: FakeBackendSocket | undefined

  constructor(socket?: FakeBackendSocket) {
    this._socket = socket
    socket?.onMessage((message) => this._onMessage(message))
  }

  /** Whether a `context` query names a chat. */
  namesChat(context: string | null): boolean {
    return chatOf(context) !== undefined
  }

  /** `undefined` when the context names no chat. */
  list(_projectId: string, context: string | null): RemoteBrowserSession[] | undefined {
    const sessions = this._sessionsOf(context)
    return sessions?.map(described)
  }

  open(
    projectId: string,
    context: string | null,
    body: OpenBody,
  ): RemoteBrowserSession | undefined {
    const sessions = this._sessionsOf(context)
    if (!sessions) return undefined
    let mine = sessions.find((session) => session.holder?.kind === 'person')
    if (!mine) {
      mine = {
        sessionId: `person-${randomUUID()}`,
        url: FAKE_BROWSER_PAGE_URL,
        title: FAKE_BROWSER_TITLE,
        holder: { kind: 'person' },
        createdAt: Date.now(),
        viewport: { ...FAKE_BROWSER_VIEWPORT },
      }
      sessions.push(mine)
      const key = chatOf(context)?.key
      if (key) this._chatKeys.set(mine.sessionId, key)
    }
    mine.url = /^https?:\/\//.test(body.url) ? body.url : FAKE_BROWSER_PAGE_URL
    if (body.viewport) mine.viewport = { ...body.viewport }
    this._sendIfWatched(projectId, mine)
    return described(mine)
  }

  close(
    projectId: string,
    context: string | null,
    sessionId: string,
  ): CloseRemoteBrowserSessionResponse | undefined {
    const sessions = this._sessionsOf(context)
    const session = sessions?.find((entry) => entry.sessionId === sessionId)
    if (!sessions || !session) return undefined
    sessions.splice(sessions.indexOf(session), 1)
    this._watched.delete(sessionId)
    this._stopWorking(sessionId)
    this._socket?.emit(FAKE_BROWSER_EVENT.ended, { projectId, sessionId })
    return { closed: true }
  }

  input(
    projectId: string,
    context: string | null,
    sessionId: string,
  ): RemoteBrowserActionResult | undefined {
    const session = this._find(context, sessionId)
    if (!session) return undefined
    this._sendIfWatched(projectId, session)
    return this._result(session)
  }

  resize(
    projectId: string,
    context: string | null,
    sessionId: string,
    viewport: FakeRemoteBrowserViewport,
  ): RemoteBrowserActionResult | undefined {
    const session = this._find(context, sessionId)
    if (!session) return undefined
    session.viewport = { width: viewport.width, height: viewport.height }
    this._sendIfWatched(projectId, session)
    return this._result(session)
  }

  pick(
    _projectId: string,
    context: string | null,
    sessionId: string,
    point: { x: number; y: number },
  ): RemoteBrowserNoteResult | undefined {
    const session = this._find(context, sessionId)
    if (!session) return undefined
    const hit = fakeBrowserElementAt(session.viewport, point)
    if (!hit)
      return { ...this._result(session), ok: false, error: FAKE_BROWSER_REFUSED.nothingThere }
    return {
      ...this._result(session),
      target: {
        kind: 'element',
        selector: hit.selector,
        outerHtml: hit.outerHtml,
        rect: { ...hit.box, space: 'app-viewport' },
      },
    }
  }

  mark(
    _projectId: string,
    context: string | null,
    sessionId: string,
    box: FakeRemoteBrowserBox,
  ): RemoteBrowserNoteResult | undefined {
    const session = this._find(context, sessionId)
    if (!session) return undefined
    const { x, y, width, height } = box
    return {
      ...this._result(session),
      target: { kind: 'area', rect: { x, y, width, height, space: 'app-viewport' } },
    }
  }

  private _sessionsOf(context: string | null): FakeRemoteBrowserSession[] | undefined {
    const chat = chatOf(context)
    if (!chat) return undefined
    const known = this._chats.get(chat.key)
    if (known) return known
    const sessions: FakeRemoteBrowserSession[] =
      chat.type === 'STORY'
        ? [
            {
              sessionId: `agent-${randomUUID()}`,
              url: FAKE_BROWSER_SHARED_URL,
              title: FAKE_BROWSER_TITLE,
              holder: { kind: 'agent', runId: FAKE_BROWSER_AGENT_RUN_ID },
              createdAt: Date.now(),
              viewport: { ...FAKE_BROWSER_VIEWPORT },
            },
          ]
        : []
    this._chats.set(chat.key, sessions)
    for (const session of sessions) this._chatKeys.set(session.sessionId, chat.key)
    return sessions
  }

  private _find(context: string | null, sessionId: string): FakeRemoteBrowserSession | undefined {
    return this._sessionsOf(context)?.find((session) => session.sessionId === sessionId)
  }

  private _result(session: FakeRemoteBrowserSession): RemoteBrowserActionResult {
    return { sessionId: session.sessionId, ok: true, url: session.url, title: session.title }
  }

  private _onMessage({ type, projectId, sessionId }: FakeSocketMessage): void {
    if (typeof projectId !== 'string' || typeof sessionId !== 'string') return
    if (type === FAKE_BROWSER_EVENT.unwatch) {
      this._watched.delete(sessionId)
      this._stopWorking(sessionId)
      return
    }
    if (type !== FAKE_BROWSER_EVENT.watch) return
    const session = [...this._chats.values()].flat().find((entry) => entry.sessionId === sessionId)
    if (!session) return
    this._watched.set(sessionId, projectId)
    this._sendFrame(projectId, session)
    if (session.holder?.kind === 'agent') this._startWorking(projectId, session)
  }

  private _startWorking(projectId: string, session: FakeRemoteBrowserSession): void {
    this._stopWorking(session.sessionId)
    const steps = fakeAgentSteps(session.viewport)
    const say = (index: number, phase: 'start' | 'end') =>
      this._socket?.emit(FAKE_BROWSER_EVENT.agentActivity, {
        projectId,
        chatKey: this._chatKeys.get(session.sessionId) ?? '',
        activity: { ...steps[index], sessionId: session.sessionId, phase },
      })
    let at = 0
    say(at, 'start')
    const timer = setInterval(() => {
      say(at, 'end')
      at = (at + 1) % steps.length
      say(at, 'start')
    }, FAKE_BROWSER_AGENT_STEP_MS)
    ;(timer as unknown as { unref?: () => void }).unref?.()
    this._working.set(session.sessionId, timer)
  }

  private _stopWorking(sessionId: string): void {
    const timer = this._working.get(sessionId)
    if (timer) clearInterval(timer)
    this._working.delete(sessionId)
  }

  private _sendIfWatched(projectId: string, session: FakeRemoteBrowserSession): void {
    if (this._watched.get(session.sessionId) === projectId) this._sendFrame(projectId, session)
  }

  private _sendFrame(projectId: string, session: FakeRemoteBrowserSession): void {
    this._socket?.emit(FAKE_BROWSER_EVENT.frame, {
      projectId,
      sessionId: session.sessionId,
      frame: fakeBrowserFrame(session.viewport),
    })
  }
}
