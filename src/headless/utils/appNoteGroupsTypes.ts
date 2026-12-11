import type { FilePreviewKind } from 'thefactory-tools/types'
import type { AppNoteRow } from './appNotesTypes'

/** What a group of notes is on, for its icon: a kind of file, the app, a website or Overseer. */
export type AppNoteGroupIcon = FilePreviewKind | 'app' | 'website' | 'overseer'

/** A message's (or the composer's) notes on one file or page, in the order they were made. */
export type AppNoteGroup = {
  /** `file:<path>` for a file, else the page's kind and name. */
  key: string
  /** The file's name, or the page as notes name it. */
  name: string
  icon: AppNoteGroupIcon
  /** The attached file the notes are on. */
  file?: string
  /** `1 note`, `3 notes`. */
  count: string
  /** Each keeps its number from the order made, so a group may read 1, 4. */
  rows: AppNoteRow[]
}
