import type { AppNote, AppPointingPage } from './appNotesTypes'
import type { NotesPanelNotes, NotesPanelState } from './notesPanelTypes'

/** A note's kept picture, opened in the image viewer: for a note on Overseer or the app. */
export type SentNotePicture = {
  kind: 'picture'
  /** The kept attachment path of the picture. */
  file: string
  /** `Picture of note 1`. */
  title: string
}

/**
 * What opening a sent note does: the file (or the note's picture) beside the chat at the note's
 * place, only that message's notes on it drawn, this one flashing, and the notes panel pinned on
 * that message's notes with this one selected.
 */
export type SentNoteOpening = {
  open: Extract<AppPointingPage, { kind: 'attachment' }> | SentNotePicture
  /** The message's notes drawn on what opens: those on the file, or only the note on its own picture. */
  notes: AppNote[]
  /** The note opened: it flashes, and is selected in the panel. */
  noteId: string
  panel: NotesPanelState
  /** The panel's rows: the message's notes on the same file or page, numbered as the message numbers them. */
  panelNotes: NotesPanelNotes
  /** How many of the message's notes are on other files or pages. */
  elsewhere: number
}
