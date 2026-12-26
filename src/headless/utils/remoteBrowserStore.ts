import { getChatContextKey } from 'thefactory-tools/utils'
import type { AppNote, AppNotePage } from './appNotesTypes'
import { extractErrorMessage } from '../api/errorMessage'
import {
  canGoBack,
  canGoForward,
  driverOf,
  pickRing,
  shownSession,
  toChatAppNote,
} from './remoteBrowser'
import { normalizeAddress } from './webAddress'
import { agentPageOf } from './remoteBrowserAgent'
import {
  REMOTE_BROWSER_AGENT_CLEAR_MS,
  REMOTE_BROWSER_EMPTY_STATE,
  REMOTE_BROWSER_EVENT,
  REMOTE_BROWSER_MESSAGE,
  REMOTE_BROWSER_RECORDING_IDLE,
  REMOTE_BROWSER_TEXT,
} from './remoteBrowserConstants'
import { remoteBrowserLocalRefusalOf, remoteBrowserRecordingCapped } from './remoteBrowserRecording'
import type {
  RemoteBrowserAgentActivityEvent,
  RemoteBrowserBox,
  RemoteBrowserFrame,
  RemoteBrowserInput,
  RemoteBrowserMode,
  RemoteBrowserNote,
  RemoteBrowserNoteResult,
  RemoteBrowserLocalRefusedEvent,
  RemoteBrowserPoint,
  RemoteBrowserRecordingEvent,
  RemoteBrowserSessionsChangedEvent,
  RemoteBrowserRecordingStopped,
  RemoteBrowserSession,
  RemoteBrowserSize,
  RemoteBrowserState,
  RemoteBrowserStoreOptions,
} from './remoteBrowserTypes'

type SessionEvent = AppNotePage

const newest = (sessions: RemoteBrowserSession[]) =>
  sessions.reduce<RemoteBrowserSession | undefined>(
    (best, session) => (!best || session.createdAt > best.createdAt ? session : best),
    undefined,
  )

/**
 * The browsers beside one chat, as the person sees and drives them: which one is shown, its live
 * frames over the socket (watched only while shown), the page's address and history, and the
 * picks and marks on their way to the chat. A group or Overseer chat's pages may be under any of
 * its projects: each project an event names for the chat is followed, and each page is watched,
 * driven and noted through its own project. Every change shows at once and goes back when the
 * backend refuses it; a request already on its way is never sent twice.
 */
export class RemoteBrowserStore {
  private state: RemoteBrowserState = REMOTE_BROWSER_EMPTY_STATE
  private readonly listeners = new Set<() => void>()
  private readonly offs: (() => void)[] = []
  private started = false
  private visible = true
  private connected = true
  private watching: AppNotePage | null = null
  private opening: string | null = null
  private closing: string | null = null
  private readonly sizes = new Map<string, string>()
  private nextNote = 0
  private readonly followed: string[]
  private readonly sessionProjects = new Map<string, string>()
  private readonly noteProjects = new Map<string, string>()
  private agentClear: ReturnType<typeof setTimeout> | null = null
  private readonly recordedFiles = new Set<string>()

  private readonly options: RemoteBrowserStoreOptions

  constructor(options: RemoteBrowserStoreOptions) {
    this.options = options
    this.followed = [options.projectId]
  }

  getState = (): RemoteBrowserState => this.state

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  start(): void {
    const { socket } = this.options
    this.started = true
    this.offs.push(
      socket.on<SessionEvent & { frame: RemoteBrowserFrame }>(REMOTE_BROWSER_EVENT.frame, (data) =>
        this.onFrame(data),
      ),
      socket.on<SessionEvent>(REMOTE_BROWSER_EVENT.ended, (data) => this.onEnded(data)),
      socket.on<SessionEvent & { error: string }>(REMOTE_BROWSER_EVENT.refused, (data) =>
        this.onRefused(data),
      ),
      socket.on<RemoteBrowserSessionsChangedEvent>(REMOTE_BROWSER_EVENT.changed, (data) => {
        if (data.chatKey !== getChatContextKey(this.options.context)) return
        if (data.projectId) this.follow(data.projectId)
        void this.refresh(data.projectId)
      }),
      socket.on<RemoteBrowserAgentActivityEvent>(REMOTE_BROWSER_EVENT.agentActivity, (data) =>
        this.onAgentActivity(data),
      ),
      socket.on<RemoteBrowserRecordingEvent>(REMOTE_BROWSER_EVENT.recording, (data) =>
        this.onRecording(data),
      ),
      socket.on<RemoteBrowserLocalRefusedEvent>(REMOTE_BROWSER_EVENT.localRefused, (data) =>
        this.onLocalRefused(data),
      ),
      socket.onReconnect(() => {
        this.watching = null
        void this.refresh()
      }),
    )
    void this.refresh()
  }

  stop(): void {
    this.started = false
    this.stopAgentClear()
    this.sync()
    this.offs.splice(0).forEach((off) => off())
  }

  setVisible(visible: boolean): void {
    this.visible = visible
    this.sync()
  }

  setConnected(connected: boolean): void {
    this.connected = connected
    if (!connected) {
      this.watching = null
      if (this.state.shownId && (this.state.status === 'live' || this.state.status === 'opening'))
        this.set({ status: 'reconnecting' })
      return
    }
    this.sync()
  }

  /** Read the chat's pages again: in one project, or in every project followed. */
  async refresh(projectId?: string): Promise<void> {
    const { api, context } = this.options
    const read = await Promise.all(
      (projectId ? [projectId] : [...this.followed]).map(async (project) => {
        try {
          return { project, sessions: await api.list(project, context) }
        } catch (err) {
          this.set({ error: extractErrorMessage(err, REMOTE_BROWSER_TEXT.openFailed) })
          return null
        }
      }),
    )
    const listed = read.filter((projectRead) => projectRead !== null)
    if (!listed.length) return
    const replaced = new Set(listed.map((projectRead) => projectRead.project))
    const kept = this.state.sessions.filter(
      (session) => !replaced.has(this.projectOf(session.sessionId)),
    )
    for (const session of this.state.sessions)
      if (replaced.has(this.projectOf(session.sessionId)))
        this.sessionProjects.delete(session.sessionId)
    for (const { project, sessions: listedSessions } of listed)
      for (const session of listedSessions) this.sessionProjects.set(session.sessionId, project)
    const fresh = listed.flatMap((projectRead) => projectRead.sessions)
    const known = new Set(this.state.sessions.map((session) => session.sessionId))
    const shared = newest(
      fresh.filter((session) => session.holder?.kind === 'agent' && !known.has(session.sessionId)),
    )
    const sessions = [...kept, ...fresh]
    const still = sessions.find((session) => session.sessionId === this.state.shownId)
    const shown = shared ?? still ?? newest(sessions)
    this.set({ sessions })
    if (shown && shown.sessionId !== this.state.shownId) this.showSession(shown)
    this.sync()
  }

  show(sessionId: string): void {
    const session = this.state.sessions.find((s) => s.sessionId === sessionId)
    if (!session || sessionId === this.state.shownId) return
    this.showSession(session)
    this.sync()
  }

  /**
   * Show the page a note is on, reading its project first when the page is not yet known: a page
   * the chat's agent opened under another of the chat's projects. A page that is gone changes
   * nothing.
   */
  async showPage({ projectId, sessionId }: AppNotePage): Promise<void> {
    if (this.sessionProjects.get(sessionId) !== projectId) {
      this.follow(projectId)
      await this.refresh(projectId)
    }
    this.show(sessionId)
  }

  /** Show a page the backend opened for the person, held in `projectId`'s browsers (`''`: the chat's own). */
  showOpened(session: RemoteBrowserSession, projectId: string): void {
    this.follow(projectId)
    this.sessionProjects.set(session.sessionId, projectId)
    const live = session.sessionId === this.state.shownId && this.state.status === 'live'
    this.set({
      sessions: [
        ...this.state.sessions.filter((known) => known.sessionId !== session.sessionId),
        session,
      ],
      shownId: session.sessionId,
      address: session.url,
      title: session.title,
      takenOver: false,
      draft: null,
      error: null,
      localAddress: null,
      ...(live ? {} : { status: 'opening', frame: null }),
      ...this.pushed(session.url),
    })
    this.sync()
  }

  async open(typed: string, viewport?: RemoteBrowserSize): Promise<void> {
    await this.go(typed, 'push', viewport)
  }

  async reload(): Promise<void> {
    if (this.state.address) await this.go(this.state.address, 'stay')
  }

  canGoBack = (): boolean => canGoBack(this.state)

  canGoForward = (): boolean => canGoForward(this.state)

  async back(): Promise<void> {
    if (this.canGoBack()) await this.go(this.state.history[this.state.historyAt - 1], -1)
  }

  async forward(): Promise<void> {
    if (this.canGoForward()) await this.go(this.state.history[this.state.historyAt + 1], 1)
  }

  async close(): Promise<void> {
    const session = shownSession(this.state)
    if (session && session.holder?.kind !== 'agent') await this.closeSession(session)
  }

  /** Closes the chat's agent's page, as the person asks once the agent is done with it. */
  async closeAgentPage(): Promise<void> {
    const session = agentPageOf(this.state)
    if (session) await this.closeSession(session)
  }

  setMode(mode: RemoteBrowserMode): void {
    this.set({ mode, draft: null })
  }

  takeOver(): void {
    this.set({ takenOver: true })
  }

  handBack(): void {
    this.set({ takenOver: false })
  }

  async send(input: RemoteBrowserInput): Promise<void> {
    const sessionId = this.state.shownId
    if (!sessionId || this.state.status !== 'live' || driverOf(this.state) === 'agent') return
    const { api, context } = this.options
    try {
      const result = await api.input(this.projectOf(sessionId), context, sessionId, input)
      if (!result.ok) {
        this.set({ error: result.error ?? REMOTE_BROWSER_TEXT.inputFailed })
        return
      }
      this.reached(sessionId, result.url, result.title)
    } catch (err) {
      this.set({ error: extractErrorMessage(err, REMOTE_BROWSER_TEXT.inputFailed) })
    }
  }

  async resize(size: RemoteBrowserSize): Promise<void> {
    const sessionId = this.state.shownId
    const viewport = { width: Math.round(size.width), height: Math.round(size.height) }
    if (!sessionId || driverOf(this.state) === 'agent' || viewport.width < 1 || viewport.height < 1)
      return
    const key = `${viewport.width}x${viewport.height}`
    if (this.sizes.get(sessionId) === key) return
    this.sizes.set(sessionId, key)
    try {
      await this.options.api.resize(
        this.projectOf(sessionId),
        this.options.context,
        sessionId,
        viewport,
      )
    } catch {
      this.sizes.delete(sessionId)
    }
  }

  async pick(point: RemoteBrowserPoint): Promise<void> {
    await this.note('pick', pickRing(point), (api, sessionId) =>
      api.pick(this.projectOf(sessionId), this.options.context, sessionId, point),
    )
  }

  async mark(box: RemoteBrowserBox): Promise<void> {
    await this.note('mark', box, (api, sessionId) =>
      api.mark(this.projectOf(sessionId), this.options.context, sessionId, box),
    )
  }

  addDraft(comment: string): void {
    const draft = this.state.draft
    if (!draft) return
    const note = { ...draft, comment }
    this.set({ draft: null, mode: 'browse' })
    if (!this.handOver(note)) this.set({ notes: [...this.state.notes, note] })
  }

  cancelDraft(): void {
    this.set({ draft: null, mode: 'browse' })
  }

  editNote(id: string, comment: string): void {
    this.set({ notes: this.state.notes.map((n) => (n.id === id ? { ...n, comment } : n)) })
  }

  removeNote(id: string): void {
    this.set({ notes: this.state.notes.filter((n) => n.id !== id) })
  }

  clearNotes(): void {
    this.set({ notes: [] })
  }

  /** The staged notes the browser has answered for, as the chat sends them. */
  appNotes(): AppNote[] {
    return this.state.notes.flatMap((note) => {
      const appNote = toChatAppNote(note, this.noteProject(note.id))
      return appNote ? [appNote] : []
    })
  }

  async retry(): Promise<void> {
    if (this.state.status === 'ended') {
      if (this.state.address) await this.go(this.state.address, 'stay')
      return
    }
    this.watching = null
    await this.refresh()
  }

  dismissError(): void {
    this.set({ error: null })
  }

  /** Records the page shown: the timer chip shows at once, and Record comes back if it is refused. */
  async startRecording(): Promise<void> {
    const sessionId = this.state.shownId
    const before = this.state.recording
    if (!sessionId || before.phase !== 'idle') return
    this.set({
      recording: {
        phase: 'recording',
        sessionId,
        startedAtMs: Date.now(),
        maxSec: before.maxSec,
        capped: false,
      },
    })
    const { context, client } = this.options
    try {
      const started = await this.options.api.startRecording(
        this.projectOf(sessionId),
        context,
        sessionId,
        {
          client: client ?? 'web',
        },
      )
      const now = this.state.recording
      if (now.phase === 'recording' && now.sessionId === sessionId)
        this.set({ recording: { ...now, maxSec: started.maxSec } })
    } catch (err) {
      this.set({
        recording: before,
        error: extractErrorMessage(err, REMOTE_BROWSER_TEXT.recordStartFailed),
      })
    }
  }

  /** Stops recording at once; the kept video goes to `onRecorded` once the backend has it. */
  async stopRecording(): Promise<void> {
    const recording = this.state.recording
    const sessionId = recording.sessionId
    if (recording.phase !== 'recording' || !sessionId) return
    this.set({ recording: { ...REMOTE_BROWSER_RECORDING_IDLE, maxSec: recording.maxSec } })
    try {
      this.recorded(
        await this.options.api.stopRecording(
          this.projectOf(sessionId),
          this.options.context,
          sessionId,
        ),
      )
    } catch (err) {
      this.set({
        recording,
        error: extractErrorMessage(err, REMOTE_BROWSER_TEXT.recordStopFailed),
      })
    }
  }

  /** "Allow this local address": the bar goes at once and the address opens once it is allowed. */
  async allowLocalAddress(): Promise<void> {
    const asked = this.state.localAddress
    if (!asked) return
    this.set({ localAddress: null, address: asked.url, status: 'opening', error: null })
    try {
      await this.options.api.allowHost(
        asked.sessionId ? this.projectOf(asked.sessionId) : this.options.projectId,
        this.options.context,
        { host: asked.host, ...(asked.sessionId ? { sessionId: asked.sessionId } : {}) },
      )
    } catch (err) {
      this.set({
        localAddress: asked,
        error: extractErrorMessage(err, REMOTE_BROWSER_TEXT.allowFailed),
      })
      return
    }
    await this.go(asked.url, 'push')
  }

  /** Cancel on the local-address bar: the page shown stays. */
  cancelLocalAddress(): void {
    if (!this.state.localAddress) return
    this.set({ localAddress: null, address: shownSession(this.state)?.url ?? '' })
  }

  private async closeSession(session: RemoteBrowserSession): Promise<void> {
    if (this.closing === session.sessionId) return
    const before = this.state
    this.closing = session.sessionId
    const sessions = before.sessions.filter((s) => s.sessionId !== session.sessionId)
    this.set({ sessions })
    if (session.sessionId === before.shownId) {
      const next = newest(sessions)
      this.set({ draft: null })
      if (next) this.showSession(next)
      else this.set({ shownId: null, status: 'idle', frame: null, address: '', title: '' })
    }
    this.sync()
    try {
      await this.options.api.close(
        this.projectOf(session.sessionId),
        this.options.context,
        session.sessionId,
      )
    } catch {
      this.set({
        sessions: before.sessions,
        shownId: before.shownId,
        status: before.status,
        frame: before.frame,
        address: before.address,
        title: before.title,
        error: REMOTE_BROWSER_TEXT.closeFailed,
      })
      this.sync()
    } finally {
      this.closing = null
    }
  }

  private follow(projectId: string): void {
    if (!this.followed.includes(projectId)) this.followed.push(projectId)
  }

  private projectOf(sessionId: string): string {
    return this.sessionProjects.get(sessionId) ?? this.options.projectId
  }

  /** The scope a page is held in, which its socket messages name: as it was listed or opened, else its project. */
  private scopeOf(sessionId: string): string {
    return (
      this.state.sessions.find((session) => session.sessionId === sessionId)?.scope ??
      this.projectOf(sessionId)
    )
  }

  private noteProject(noteId: string): string {
    return this.noteProjects.get(noteId) ?? this.options.projectId
  }

  private set(patch: Partial<RemoteBrowserState>): void {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((listener) => listener())
  }

  private showSession(session: RemoteBrowserSession): void {
    this.set({
      shownId: session.sessionId,
      address: session.url,
      title: session.title,
      status: 'opening',
      frame: null,
      takenOver: false,
      draft: null,
    })
  }

  private sync(): void {
    const { socket } = this.options
    const shownId = this.state.shownId
    const wanted: AppNotePage | null =
      this.started && this.visible && this.connected && shownId
        ? { projectId: this.scopeOf(shownId), sessionId: shownId }
        : null
    if (
      wanted?.sessionId === this.watching?.sessionId &&
      wanted?.projectId === this.watching?.projectId
    )
      return
    if (this.watching) socket.send({ type: REMOTE_BROWSER_MESSAGE.unwatch, ...this.watching })
    this.watching =
      wanted &&
      socket.send({ type: REMOTE_BROWSER_MESSAGE.watch, ...wanted, ...this.watchContext() })
        ? wanted
        : null
  }

  private watchContext(): { context?: string } {
    const { context } = this.options
    return context.groupId && !context.projectId ? { context: JSON.stringify(context) } : {}
  }

  private async go(
    typed: string,
    step: 'push' | 'stay' | -1 | 1,
    viewport?: RemoteBrowserSize,
  ): Promise<void> {
    const url = normalizeAddress(typed)
    if (!url) {
      this.set({ error: REMOTE_BROWSER_TEXT.badAddress })
      return
    }
    if (this.opening === url) return
    const before = this.state
    this.opening = url
    this.set({ address: url, status: 'opening', error: null, draft: null, localAddress: null })
    try {
      const session = await this.options.api.open(this.options.projectId, this.options.context, {
        url,
        ...(viewport ? { viewport } : {}),
      })
      if (this.opening !== url) return
      this.sessionProjects.set(session.sessionId, this.options.projectId)
      const sessions = [
        ...this.state.sessions.filter((s) => s.sessionId !== session.sessionId),
        session,
      ]
      const moved =
        step === 'push'
          ? this.pushed(session.url)
          : step === 'stay'
            ? {}
            : { historyAt: this.state.historyAt + step }
      this.set({
        sessions,
        shownId: session.sessionId,
        address: session.url,
        title: session.title,
        takenOver: false,
        ...moved,
      })
      this.sync()
    } catch (err) {
      if (this.opening !== url) return
      const local = remoteBrowserLocalRefusalOf(err)
      this.set(
        local
          ? { status: before.status, localAddress: { host: local.host, url } }
          : {
              address: before.address,
              title: before.title,
              status: before.status,
              error: extractErrorMessage(err, REMOTE_BROWSER_TEXT.openFailed),
            },
      )
    } finally {
      if (this.opening === url) this.opening = null
    }
  }

  private pushed(url: string): Pick<RemoteBrowserState, 'history' | 'historyAt'> {
    const { history, historyAt } = this.state
    if (history[historyAt] === url) return { history, historyAt }
    const next = [...history.slice(0, historyAt + 1), url]
    return { history: next, historyAt: next.length - 1 }
  }

  private reached(sessionId: string, url: string, title: string): void {
    if (sessionId !== this.state.shownId || url === this.state.address) return
    this.set({ address: url, title, ...this.pushed(url) })
  }

  private async note(
    kind: RemoteBrowserNote['kind'],
    box: RemoteBrowserBox,
    take: (
      api: RemoteBrowserStoreOptions['api'],
      sessionId: string,
    ) => Promise<RemoteBrowserNoteResult>,
  ): Promise<void> {
    const sessionId = this.state.shownId
    if (!sessionId || this.state.status !== 'live') return
    const metadata = this.state.frame?.metadata
    const id = `remote-browser-note-${++this.nextNote}`
    this.noteProjects.set(id, this.projectOf(sessionId))
    this.set({
      draft: {
        id,
        kind,
        box,
        scroll: { x: metadata?.scrollOffsetX ?? 0, y: metadata?.scrollOffsetY ?? 0 },
        url: this.state.address,
        title: this.state.title,
        comment: '',
      },
    })
    try {
      const result = await take(this.options.api, sessionId)
      if (!result.ok || !result.target) {
        this.dropNote(id, result.error ?? REMOTE_BROWSER_TEXT.noteFailed)
        return
      }
      const target = result.target
      const found =
        target.kind === 'element' && target.rect
          ? {
              x: target.rect.x,
              y: target.rect.y,
              width: target.rect.width,
              height: target.rect.height,
            }
          : undefined
      this.fillNote(id, {
        target,
        url: result.url,
        title: result.title,
        ...(found ? { box: found } : {}),
        ...(result.screenshotFile ? { screenshotFile: result.screenshotFile } : {}),
      })
    } catch (err) {
      this.dropNote(id, extractErrorMessage(err, REMOTE_BROWSER_TEXT.noteFailed))
    }
  }

  private fillNote(id: string, patch: Partial<RemoteBrowserNote>): void {
    if (this.state.draft?.id === id) {
      this.set({ draft: { ...this.state.draft, ...patch } })
      return
    }
    const staged = this.state.notes.find((n) => n.id === id)
    if (!staged) return
    const note = { ...staged, ...patch }
    if (this.handOver(note)) this.set({ notes: this.state.notes.filter((n) => n.id !== id) })
    else this.set({ notes: this.state.notes.map((n) => (n.id === id ? note : n)) })
  }

  private dropNote(id: string, error: string): void {
    if (this.state.draft?.id === id) this.set({ draft: null, error })
    else if (this.state.notes.some((n) => n.id === id))
      this.set({ notes: this.state.notes.filter((n) => n.id !== id), error })
  }

  private handOver(note: RemoteBrowserNote): boolean {
    const take = this.options.onAddNotes
    const appNote = toChatAppNote(note, this.noteProject(note.id))
    if (!take || !appNote) return false
    take([appNote])
    this.set({ placed: [...this.state.placed, note] })
    return true
  }

  private fromItsProject(data: SessionEvent): boolean {
    return data.projectId === this.scopeOf(data.sessionId)
  }

  private onFrame(data: SessionEvent & { frame: RemoteBrowserFrame }): void {
    if (!this.fromItsProject(data) || data.sessionId !== this.state.shownId) return
    this.set({ frame: data.frame, status: 'live' })
  }

  private onEnded(data: SessionEvent): void {
    if (!this.fromItsProject(data)) return
    this.sessionProjects.delete(data.sessionId)
    const sessions = this.state.sessions.filter((s) => s.sessionId !== data.sessionId)
    if (data.sessionId !== this.state.shownId) {
      this.set({ sessions })
      return
    }
    this.watching = null
    this.set({ sessions, status: 'ended', draft: null })
  }

  private onAgentActivity({ projectId, chatKey, activity }: RemoteBrowserAgentActivityEvent): void {
    const ours =
      chatKey === getChatContextKey(this.options.context) ||
      this.state.sessions.some((session) => session.sessionId === activity.sessionId)
    if (!ours) return
    if (projectId) this.follow(projectId)
    if (activity.phase === 'start') {
      this.stopAgentClear()
      this.set({ agentActivity: activity })
      return
    }
    const current = this.state.agentActivity
    if (!current || current.sessionId !== activity.sessionId || current.action !== activity.action)
      return
    this.stopAgentClear()
    this.agentClear = setTimeout(() => {
      this.agentClear = null
      this.set({ agentActivity: null })
    }, REMOTE_BROWSER_AGENT_CLEAR_MS)
  }

  private stopAgentClear(): void {
    if (this.agentClear) clearTimeout(this.agentClear)
    this.agentClear = null
  }

  private onRefused(data: SessionEvent & { error: string }): void {
    if (!this.fromItsProject(data) || data.sessionId !== this.state.shownId) return
    this.watching = null
    this.set({ status: 'ended', error: data.error, draft: null })
  }

  private recorded(stopped: RemoteBrowserRecordingStopped): void {
    if (this.recordedFiles.has(stopped.file)) return
    this.recordedFiles.add(stopped.file)
    this.options.onRecorded?.(stopped)
  }

  private ourChat(chatKey: string): boolean {
    return chatKey === getChatContextKey(this.options.context)
  }

  private onRecording(data: RemoteBrowserRecordingEvent): void {
    if (!this.ourChat(data.chatKey)) return
    const now = this.state.recording
    if (data.state === 'recording') {
      if (now.phase === 'recording' && now.sessionId === data.sessionId) return
      const startedAtMs = data.startedAt ? Date.parse(data.startedAt) : Date.now()
      this.set({
        recording: {
          phase: 'recording',
          sessionId: data.sessionId,
          startedAtMs: Number.isNaN(startedAtMs) ? Date.now() : startedAtMs,
          maxSec: data.maxSec ?? now.maxSec,
          capped: false,
        },
      })
      return
    }
    if (data.state === 'warning') return
    const ours = now.phase === 'recording' && now.sessionId === data.sessionId
    if (data.state === 'failed') {
      if (ours)
        this.set({
          recording: { ...REMOTE_BROWSER_RECORDING_IDLE, maxSec: now.maxSec },
          error: data.error ?? REMOTE_BROWSER_TEXT.recordStopFailed,
        })
      return
    }
    const stopped = data.stopped
    if (!stopped) return
    if (ours || now.phase === 'idle')
      this.set({
        recording: {
          ...REMOTE_BROWSER_RECORDING_IDLE,
          maxSec: now.maxSec,
          capped: remoteBrowserRecordingCapped(stopped.durationSec, now.maxSec),
        },
      })
    this.recorded(stopped)
  }

  private onLocalRefused(data: RemoteBrowserLocalRefusedEvent): void {
    if (!this.ourChat(data.chatKey)) return
    this.set({ localAddress: { host: data.host, url: data.url, sessionId: data.sessionId } })
  }
}
