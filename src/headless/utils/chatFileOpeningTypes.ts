import type { AppNoteShowPage, AttachmentPlace } from './appNotesTypes'
import type { AttachmentFile, AttachmentFileNotes } from './attachmentPointingTypes'
import type { NotesPanelNotes, NotesPanelState } from './notesPanelTypes'

/**
 * A message's notes on what opens, in place of the composer's and the agent's: a sent message's
 * notes on its file, or one note on its own kept picture.
 */
export type ChatFileMessage = {
  /** What the viewer draws (`useAttachmentPointing`'s `messageNotes`). */
  notes: AttachmentFileNotes
  /** The panel's rows, numbered as the message numbers them. */
  panelNotes: NotesPanelNotes
  /** What opens is a note's kept picture: there is nothing there to point at. */
  picture: boolean
}

/** A file of the chat to open, and a note to show once it is ready. */
export type ChatFileRequest = {
  attachment: AttachmentFile
  /** Point at it is pressed. */
  pointing: boolean
  /** Over the whole screen instead of beside the chat: the phone always asks for it. */
  fullScreen: boolean
  /** The moment, page or line it opens at. */
  place?: AttachmentPlace
  /** How its notes panel starts: the note opened is selected in it. */
  panelStart?: NotesPanelState
  /** A message's notes, drawn and listed instead of the composer's and the agent's. */
  message?: ChatFileMessage
  /** The note to go to and flash once the file is ready. */
  focusNoteId?: string
  /** Pointing again from a sent note: the notes already sent on the file show faded under Earlier. */
  earlier?: true
}

/** A note to go to and flash once the file is ready, asked again with a new `seq`. */
export type ChatFileFocus = { noteId: string; seq: number }

/** A file of the chat open in its viewer: `key` new each time it opens anew, so it starts over. */
export type ChatFileOpen = Omit<ChatFileRequest, 'focusNoteId'> & {
  key: number
  focus?: ChatFileFocus
}

/** The project page a note was made on, opened beside the chat. */
export type ChatNotePage = Extract<AppNoteShowPage, { kind: 'app' | 'website' }>

/** What opening a note asks the chat to show: one of its files (or a note's picture), or a page. */
export type ChatNoteOpening =
  | { kind: 'file'; file: ChatFileRequest }
  | { kind: 'page'; page: ChatNotePage; noteId: string }

/** The page the agent has open beside the chat, as the remote browser lists it. */
export type ChatAgentPage = { url?: string; title?: string }

/** The sent note a person opened from the chat, and the file or page it opened. */
export type ChatOpenedSentNote =
  | { noteId: string; file: string }
  | { noteId: string; page: ChatNotePage }

/** What the chat has open over it or beside it: a file by its path, or a project's page. */
export type ChatShownNow = { file?: string; page?: ChatNotePage }
