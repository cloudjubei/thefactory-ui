import type { AppNoteRow } from './appNotesTypes'

/** One page a recording visited, as the strip under the scrubber draws it. */
export type RecordingPageBlock = {
  key: string
  /** The page's title, else its short address: `Pricing`. */
  label: string
  /** The name and the address, for a hover and a screen reader: `Pricing · acme.com/pricing`. */
  title: string
  startSec: number
  endSec: number
  /** Where it starts along the clip: 0 at the start, 1 at the end. */
  at: number
  /** How much of the clip it takes, 0 to 1. */
  width: number
  /** It is the page showing at the player's time. */
  current: boolean
}

/** A line in a notes list where the recording went to another page. */
export type NotesPageLine = {
  kind: 'page'
  key: string
  /** `0:31`. */
  time: string
  /** `Pricing`. */
  name: string
  /** `acme.com/pricing`. */
  address: string
}

/** A notes list read with the pages visited: page lines between the note rows, in time order. */
export type NotesPageEntry = NotesPageLine | { kind: 'note'; row: AppNoteRow }
