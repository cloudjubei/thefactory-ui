import type {
  AppNoteActivity,
  ChatRecordingPageChange,
  ChatRecordingRef,
  RecordingClient,
} from 'thefactory-tools/types'
import type { AppNote } from './appNotesTypes'
import type {
  AllowRemoteBrowserHostData,
  ChatAppNoteTarget,
  ChatContext,
  RemoteBrowserActionResult,
  RemoteBrowserNoteResult,
  RemoteBrowserSession,
  SendRemoteBrowserInputData,
  UiScreencastFrame,
  UiScreencastFrameMetadata,
} from '../api/generated'

export type {
  RemoteBrowserActionResult,
  RemoteBrowserNoteResult,
  RemoteBrowserSession,
  UiScreencastFrame as RemoteBrowserFrame,
  UiScreencastFrameMetadata as RemoteBrowserFrameMetadata,
}

/** One step of the agent's work on its page: `remoteBrowser:agent-activity`'s `activity`. */
export type RemoteBrowserAgentActivity = AppNoteActivity

/** `remoteBrowser:agent-activity`: what the agent of a chat does on one of its pages. */
export type RemoteBrowserAgentActivityEvent = RemoteBrowserScopeFields & {
  chatKey: string
  activity: RemoteBrowserAgentActivity
}

/**
 * What the agent does on the shown page, as the view draws it: the box it acts on and where its
 * pointer goes, both in view points; neither when it acts on the whole page.
 */
export type RemoteBrowserAgentMark = {
  action: RemoteBrowserAgentActivity['action']
  box: RemoteBrowserBox | null
  pointer: RemoteBrowserPoint | null
}

/** One thing done to a page: a click, a move, the wheel, a key or typed text, at viewport points. */
export type RemoteBrowserInput = SendRemoteBrowserInputData['body']

/** What a press on the page does: drive it, pick an element, or mark an area. */
export type RemoteBrowserMode = 'browse' | 'pick' | 'mark'

/**
 * Where the shown browser stands: none yet, a page on its way, live frames, the socket gone
 * (frames come back on their own), or the browser closed.
 */
export type RemoteBrowserStatus = 'idle' | 'opening' | 'live' | 'reconnecting' | 'ended'

/** Who drives the shown browser: the person, or the chat's agent until the person takes over. */
export type RemoteBrowserDriver = 'person' | 'agent'

export type RemoteBrowserPoint = { x: number; y: number }

export type RemoteBrowserBox = { x: number; y: number; width: number; height: number }

export type RemoteBrowserSize = { width: number; height: number }

/**
 * A pick or mark: first the popover's subject, then staged until it goes with a message. Its box
 * is in page viewport points at the scroll it was taken at; a pick's target comes from the
 * browser, so it is pending until then.
 */
export type RemoteBrowserNote = {
  id: string
  kind: 'pick' | 'mark'
  box: RemoteBrowserBox
  scroll: RemoteBrowserPoint
  url: string
  /** The page's title when the note was taken. */
  title?: string
  comment: string
  target?: ChatAppNoteTarget
  screenshotFile?: string
}

export type RemoteBrowserState = {
  /** The chat's browsers: the person's own and those its agent opened. */
  sessions: RemoteBrowserSession[]
  shownId: string | null
  /** The shown page's address, as the address field reads it. */
  address: string
  title: string
  status: RemoteBrowserStatus
  frame: UiScreencastFrame | null
  mode: RemoteBrowserMode
  /** The person drives the agent's browser. */
  takenOver: boolean
  draft: RemoteBrowserNote | null
  notes: RemoteBrowserNote[]
  /** Notes handed to the composer, kept for where they sit on the page. */
  placed: RemoteBrowserNote[]
  /** The addresses the person went through, for Back and Forward. */
  history: string[]
  historyAt: number
  error: string | null
  /**
   * What the chat's agent is doing on one of its pages: its latest step, kept a moment after it is
   * done.
   */
  agentActivity: RemoteBrowserAgentActivity | null
  /** The recording of the shown page: Record, or the timer chip while it records. */
  recording: RemoteBrowserRecording
  /** A local address waiting for "Allow this local address". */
  localAddress: RemoteBrowserLocalAddress | null
}

/** Whether a page beside the chat is recorded now. */
export type RemoteBrowserRecordingPhase = 'idle' | 'recording'

/** A recording of a page beside the chat, as the timer chip and Record show it. */
export type RemoteBrowserRecording = {
  phase: RemoteBrowserRecordingPhase
  sessionId: string | null
  /** When the clip began, by this device's clock. */
  startedAtMs: number | null
  /** The longest it records before it stops by itself. */
  maxSec: number
  /** The last recording stopped by itself at `maxSec`. */
  capped: boolean
}

/** A recording started, as the backend answers. */
export type RemoteBrowserRecordingStarted = {
  sessionId: string
  startedAt: string
  maxSec: number
}

/** A recording stopped: the video kept among the chat's files, its bundle, the ref a message carries, and the pages visited. */
export type RemoteBrowserRecordingStopped = {
  sessionId: string
  file: string
  recording: string
  ref: ChatRecordingRef
  durationSec: number
  pages: ChatRecordingPageChange[]
}

/** `remoteBrowser:recording`: a recording beside a chat started, nears its end, stopped, or failed. */
export type RemoteBrowserRecordingEvent = RemoteBrowserScopeFields & {
  chatKey: string
  sessionId: string
  state: 'recording' | 'warning' | 'stopped' | 'failed'
  startedAt?: string
  maxSec?: number
  stopped?: RemoteBrowserRecordingStopped
  error?: string
}

/** A local address no one allowed yet: its host, the address that was asked for, and the page refused it, if one was. */
export type RemoteBrowserLocalAddress = { host: string; url: string; sessionId?: string }

/** What "Allow this local address" sends: the host, and the page that was refused it, if one was. */
export type RemoteBrowserAllowHostBody = AllowRemoteBrowserHostData['body']

/** How an event names where a browser is held: its scope key, and its project when the scope is one's. */
export type RemoteBrowserScopeFields = {
  /** A project's id, `group:<id>`, `overseer:chat`, or `files:<scope>` for an attached HTML file's page. */
  scope: string
  /** The project, when the scope is one's; absent for a group's or the Overseer chat's. */
  projectId?: string
}

/** `remoteBrowser:sessions-changed`: a browser beside a chat opened or closed. */
export type RemoteBrowserSessionsChangedEvent = RemoteBrowserScopeFields & { chatKey: string }

/** `remoteBrowser:refused`: a page beside a chat was stopped on its way to a local address. */
export type RemoteBrowserLocalRefusedEvent = RemoteBrowserScopeFields & {
  chatKey: string
  sessionId: string
  url: string
  code: string
  host: string
  error: string
}

/** Which app records: the agent records as itself. */
export type RemoteBrowserRecordingClient = Exclude<RecordingClient['app'], 'agent'>

/** The routes the browser beside a chat is driven through. */
export interface RemoteBrowserApi {
  list: (projectId: string, context: ChatContext) => Promise<RemoteBrowserSession[]>
  open: (
    projectId: string,
    context: ChatContext,
    body: { url: string; viewport?: RemoteBrowserSize },
  ) => Promise<RemoteBrowserSession>
  close: (projectId: string, context: ChatContext, sessionId: string) => Promise<void>
  input: (
    projectId: string,
    context: ChatContext,
    sessionId: string,
    input: RemoteBrowserInput,
  ) => Promise<RemoteBrowserActionResult>
  resize: (
    projectId: string,
    context: ChatContext,
    sessionId: string,
    viewport: RemoteBrowserSize,
  ) => Promise<RemoteBrowserActionResult>
  pick: (
    projectId: string,
    context: ChatContext,
    sessionId: string,
    point: RemoteBrowserPoint,
  ) => Promise<RemoteBrowserNoteResult>
  mark: (
    projectId: string,
    context: ChatContext,
    sessionId: string,
    box: RemoteBrowserBox,
  ) => Promise<RemoteBrowserNoteResult>
  /** Allows a local host from now on, in the scope of the page refused when `sessionId` names one; answers every host allowed. */
  allowHost: (
    projectId: string,
    context: ChatContext,
    body: RemoteBrowserAllowHostBody,
  ) => Promise<string[]>
  startRecording: (
    projectId: string,
    context: ChatContext,
    sessionId: string,
    body: { client?: RemoteBrowserRecordingClient },
  ) => Promise<RemoteBrowserRecordingStarted>
  stopRecording: (
    projectId: string,
    context: ChatContext,
    sessionId: string,
  ) => Promise<RemoteBrowserRecordingStopped>
}

/** The part of the app's socket the browser uses: `WsClient` fits it. */
export interface RemoteBrowserSocket {
  on: <T>(event: string, handler: (data: T) => void) => () => void
  onReconnect: (handler: () => void) => () => void
  send: (message: object) => boolean
}

export type RemoteBrowserStoreOptions = {
  /**
   * The project the person's own page opens in; for a group or Overseer chat, the host's pick.
   * Every project an event names for the chat is followed as well.
   */
  projectId: string
  context: ChatContext
  api: RemoteBrowserApi
  socket: RemoteBrowserSocket
  /**
   * Takes each note as it is added, for the chat's composer. Without it the notes stay staged in
   * the browser's own list.
   */
  onAddNotes?: (notes: AppNote[]) => void
  /** Takes each recording as it stops and is kept, for the chat's composer. */
  onRecorded?: (stopped: RemoteBrowserRecordingStopped) => void
  /** The app that records; `web` when left out. */
  client?: RemoteBrowserRecordingClient
}

/** The page view's badge of who drives the page shown, from `driverBadge`. */
export type RemoteBrowserDriverBadge = {
  tone: 'running' | 'empty'
  label: string
}
