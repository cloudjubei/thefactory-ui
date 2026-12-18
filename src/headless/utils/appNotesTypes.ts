import type { ReactNode } from 'react'
import type { ChatAttachmentFile, UploadChatFile } from '../api/chatAttachmentUploadTypes'
import type {
  ChatAppNote,
  ChatAppNoteAuthor,
  ChatAppNoteChangedData,
  ChatAppNoteKind,
  ChatAppNoteSource,
  ChatAppNoteTarget,
} from '../api/generated'
import type { AppDeepLink } from './appDeepLink'
import type {
  ScreenshotAnnotationPhase,
  ScreenshotCaptureAdapter,
  ScreenshotImageSize,
  ScreenshotPixelRect,
  ScreenshotPointRect,
} from './screenshotAnnotationTypes'

/** The page a note was made on: the project's app, or a website opened beside the chat. */
export type AppNoteSource = ChatAppNoteSource

/** Who made a note. Absent means the person. */
export type AppNoteAuthor = ChatAppNoteAuthor

/** One comment on picked App elements or marked areas, passed unchanged to the host's chat send API. */
export type AppNote = ChatAppNote

/** `chats:app-note`: a note the chat's agent made, changed, removed or showed on a page beside the chat. */
export type AppNoteChangedEvent = ChatAppNoteChangedData

/** A page beside the chat, by the project it is under and its session. */
export type AppNotePage = { projectId: string; sessionId: string }

/** What one `chats:app-note` says happened to one note, and the page that still shows it. */
export type AppNoteChange = Pick<AppNoteChangedEvent, 'action' | 'note'> & { page?: AppNotePage }

/**
 * The agent's notes the socket told of since the chat's messages were read: notes added or
 * changed, by id, and ids removed.
 */
export type LiveAgentAppNotes = {
  changed: ReadonlyMap<string, AppNote>
  removed: ReadonlySet<string>
}

/** The part of the app's socket the pointing hooks listen on: `WsClient` fits it. */
export interface AppNoteSocket {
  on: <T>(event: string, handler: (data: T) => void) => () => void
}

/** One thing a note points at: an element or an area. */
export type AppNoteTarget = ChatAppNoteTarget

/** A picked element as a note carries it. */
export type AppNoteElementTarget = Extract<ChatAppNoteTarget, { kind: 'element' }>

/** A marked area as a note carries it: on a page, an image, a video frame or a document page. */
export type AppNoteAreaTarget = Extract<ChatAppNoteTarget, { kind: 'area' }>

/** A moment of a video, optionally an area of its frame. */
export type AppNoteMomentTarget = Extract<ChatAppNoteTarget, { kind: 'moment' }>

/** Lines of a text document (markdown, text, code), 1-based and inclusive. */
export type AppNoteLinesTarget = Extract<ChatAppNoteTarget, { kind: 'lines' }>

/** A file attached in the chat, as a note's source. */
export type AppNoteAttachmentSource = Extract<ChatAppNoteSource, { kind: 'attachment' }>

/** What a note's picture shows when it has none: an element's words, an area, a moment, a document page or lines. */
export type AppNotePictureKind = 'element' | 'area' | 'moment' | 'page' | 'lines'

/**
 * How a note's picture sits in its thumbnail: `readable` (a picture of an app or a page: its
 * top-left part at a readable scale) or `whole` (a crop, a frame or a page area of an attached
 * file: scaled whole into the box, centred).
 */
export type AppNotePictureFit = 'readable' | 'whole'

/** Where a note's picture is drawn in its thumbnail, in the thumbnail's pixels. */
export type AppNotePictureDrawn = { left: number; top: number; width: number; height: number }

/** A box on a page, in the page's own CSS pixels. */
export type AppNoteBox = { x: number; y: number; width: number; height: number }

export type AppElementPick = Pick<AppNoteElementTarget, 'selector' | 'outerHtml'> & {
  rect?: AppNoteBox
}

/** What the app says about its page now: its title, its address inside the app, and where each asked element sits (`null` when it is not shown). */
export type AppPageFound = {
  title: string
  path: string
  rects: (AppNoteBox | null)[]
}

/** The name of the page a note is made on, as the view found it. */
export type AppNotePageName = { title?: string }

/** A project a group or Overseer chat can point at: its app when it has one, or pages opened through it. */
export type AppPointingProject = { id: string; title: string; hasApp: boolean }

/** What the + menu offers to point at: in a group or Overseer chat, the projects to choose from. */
export type AppPointingChoices = {
  /** Projects with an app; absent in a project's chat, which points at its own. */
  app?: readonly AppPointingProject[]
  /** Projects a website opens under; absent in a project's chat, and where there are none (the chat's own). */
  website?: readonly AppPointingProject[]
  /** Under Point at the app: `Acme app`, `A project’s app`. */
  appName: string
}

/**
 * What a press on the page does: use it as normal, pick an element, drag across an area, or crop a
 * picture of the page.
 */
export type AppPointingMode = 'browse' | 'pick' | 'mark' | 'capture'

/** How a host takes a picture of the page beside the chat for Capture, and keeps it with the chat. */
export type AppPointingCaptureHost = {
  /** Takes the page's pixels. Null, or one that says why it cannot, and there is no Capture. */
  adapter: ScreenshotCaptureAdapter | null
  upload: UploadChatFile
}

/** Capture under way: what the bar says and what is drawn over the page. */
export type AppPageCapture = {
  phase: ScreenshotAnnotationPhase
  error: string | null
  /** The picture taken, once it is held. */
  picture: ChatAttachmentFile | null
  image: ScreenshotImageSize | null
  /** The part kept, in the picture's pixels; null keeps all of it. */
  crop: ScreenshotPixelRect | null
  /** `Capture 3`. */
  title: string
  /** The page it is of: `Billing`, `acme.dev/pricing`. */
  where: string
  /** A drag on the picture, in the points of the picture as drawn at `shown`. */
  onCrop: (selection: ScreenshotPointRect, shown: ScreenshotImageSize) => void
  /** Keeps the crop with its note as a row in the composer. */
  onAdd: (comment: string) => void
  /** Takes the picture again after it failed, or adds again after the upload failed. */
  onRetry: () => void
  /** Drops the picture and goes back to the mode before Capture. */
  onCancel: () => void
}

/** The pointing bar's Options. */
export type AppPointingOptions = {
  /** After a note, stay in Pick or Mark instead of going back to Browse. */
  keepPicking: boolean
  /** Each note row shows a picture of what it points at. */
  pictures: boolean
  /** Picked things keep a numbered badge and outline on the page. */
  numbers: boolean
}

/** What the pointing bar shows and changes while a page is open beside the chat. */
export type AppPointing = {
  source: AppNoteSource
  /** What is pointed at, as the bar names it: `Acme app`, `Website`. */
  name: string
  mode: AppPointingMode
  onModeChange: (mode: AppPointingMode) => void
  options: AppPointingOptions
  onOptionsChange: (options: AppPointingOptions) => void
  /** Stops pointing and closes the page. */
  onClose: () => void
  /** Offered when the host can take a picture of this page: Capture shows beside Mark. */
  capture?: AppPageCapture
  /**
   * The page shown is the one the chat's agent drives: the bar is the agent's, saying so, and Close
   * becomes a neutral Hide, since hiding the page never stops the agent.
   */
  agentDrives?: boolean
  /**
   * The agent drives the page now, from `useAgentDriving`: the bar says it uses the page and that it
   * keeps working on Hide. Otherwise the page is only left open: the bar names it, quietly.
   */
  agentWorking?: boolean
  /** While the agent drives and works: what it is doing now, from `agentPageCaption`. */
  agentCaption?: string | null
  /** While a website is shown: Record, and why its last recording stopped by itself. */
  recording?: AppPointingRecording
}

/** What the bar offers for recording the page shown, from `remoteBrowserBarRecording`. */
export type AppPointingRecording = {
  /** Record: a page is shown and none records. */
  onRecord?: () => void
  /** Why the last recording stopped by itself: `Stopped at 10:00, the longest a recording runs.` */
  notice?: string
}

/** What an app or website view draws and does while pointing. The tools stay outside the view. */
export type AppPagePointing = {
  mode: AppPointingMode
  options: AppPointingOptions
  /** The composer's notes (numbered in order) and the agent's notes on this page. */
  notes: readonly AppNote[]
  /** A note row or badge under the pointer: its badge and row show linked. */
  linkedNoteId?: string | null
  onLinkNote?: (id: string | null) => void
  /** A note shown on the page just now: it flashes. */
  flashNoteId?: string | null
  /**
   * A pick or a mark with its note, for a view that makes notes itself (the project app), and the
   * page it was made on as the view found it.
   */
  onAddNote?: (target: AppNoteTarget, comment: string, page?: AppNotePageName) => void
  /** A view that hands notes on by itself (the website) says one was added. */
  onNoteAdded?: () => void
  /** Capture, when the host offers it: drawn over the page while its picture is held. */
  capture?: AppPageCapture
}

/** A note drawn on its page: its badge, whose it is, and where it sits in the view. */
export type AppPageMark = {
  id: string
  /** `1`, `2` for the person's notes; `A1` for the agent's. */
  badge: string
  agent: boolean
  kind: 'element' | 'area'
  box: { x: number; y: number; width: number; height: number }
  /** A note already sent, shown while pointing again: drawn faint. */
  dimmed?: true
}

/** A pick or mark waiting for its note in the popover. */
export type AppNoteDraft = { target: AppNoteTarget }

/** What a new note is made of, for {@link withAppNote}. */
export type AppNoteInput = {
  projectId: string
  target: AppNoteTarget
  comment: string
  /** The page it was made on. */
  source: AppNoteSource
  deepLink?: AppDeepLink | null
  /** The page as the view found it; names the note's page when neither the host nor the view link does. */
  page?: AppNotePageName
  author?: AppNoteAuthor
  /** The kept picture of the target. */
  screenshotFile?: string
  /** How it was made; left out, a Mark for an area and a Pick otherwise. */
  kind?: ChatAppNoteKind
}

/** One note as a row or a badge shows it. */
export type AppNoteRow = {
  id: string
  number: number
  label: string
  /** `Pick · Billing`, `Mark · acme.dev/settings`. */
  where: string
  comment: string
  agent: boolean
  /** What the picture shows when there is no screenshot: the element's words, the selected or first quoted line of lines, else nothing. */
  pictureText: string
  pictureKind: AppNotePictureKind
  pictureFit: AppNotePictureFit
  /** The attached file it is on, for a note on a chat's file. */
  file?: string
  /** Show opens it: its page or file, else its kept picture; false with none of them. */
  showable: boolean
  screenshotFile?: string
}

/** Where in an attached file a note is: its moment, its page, or its first line. */
export type AttachmentPlace = { timeSec?: number; page?: number; line?: number }

/**
 * What opens beside the chat: a project's app or website, or a file attached in the chat (at a
 * place, for a note on it).
 */
export type AppNoteShowPage =
  | { kind: 'app' | 'website'; projectId: string }
  | ({
      kind: 'attachment'
      projectId?: string
      file: string
      media: AppNoteAttachmentSource['media']
      title: string
    } & AttachmentPlace)

/** What a chat points at beside it: the same shapes a note opens. */
export type AppPointingPage = AppNoteShowPage

export interface AppNoteComposerProps {
  appNotes?: AppNote[]
  onChangeAppNotes?: (notes: AppNote[]) => void
  /**
   * The + menu's Point at the app: the host opens the app beside the chat, pointing; the project
   * the person chose from `pointingProjects`, if the chat has them.
   */
  onPointAtApp?: (projectId?: string) => void
  /** The app's name, under Point at the app: `Acme app`. */
  appName?: string
  /** The + menu's Open a website: the host opens a website beside the chat, pointing. */
  onOpenWebsite?: (projectId?: string) => void
  /**
   * A group or Overseer chat's projects: Point at the app and Open a website ask which one first,
   * unless there is only one to choose.
   */
  pointingProjects?: readonly AppPointingProject[]
  /** While a page is open beside the chat: the bar above the composer. */
  pointing?: AppPointing
  /**
   * While the chat's agent uses a page: `AgentPageBand`, a band right above the composer (and above
   * the pointing bar).
   */
  agentBand?: ReactNode
  /** A row's Show on page: the host opens the note's page if it is closed and flashes the note. */
  onShowNote?: (id: string) => void
  linkedNoteId?: string | null
  onLinkNote?: (id: string | null) => void
}
