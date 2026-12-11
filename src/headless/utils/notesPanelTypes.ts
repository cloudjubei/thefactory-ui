import type { AppNoteRow } from './appNotesTypes'

/** Where the one notes panel is: behind its edge tab, slid over the file, or pinned beside it. */
export type NotesPanelShown = 'hidden' | 'revealed' | 'pinned'

/** Whose notes the panel lists: every note on the file, or one sent message's on it. */
export type NotesPanelFocus =
  | { kind: 'file' }
  | {
      kind: 'message'
      /** The message's author: its notes are the person's (read only once sent) or the agent's. */
      author: 'person' | 'agent'
      /** When the message was sent, as the clock shows it: `10:42`. */
      time: string
    }

/** The panel's state, one per open viewer. */
export type NotesPanelState = {
  shown: NotesPanelShown
  focus: NotesPanelFocus
  selectedNoteId: string | null
}

/** What changes the panel. */
export type NotesPanelEvent =
  | { type: 'reveal' }
  | { type: 'hide' }
  | { type: 'leave' }
  | { type: 'togglePin' }
  | { type: 'select'; noteId: string | null }
  | {
      type: 'openMessage'
      author: 'person' | 'agent'
      time: string
      noteId: string
    }
  | { type: 'showFile' }

/** One section of the panel: the person's notes (editable), a sent message's (read only), or the agent's. */
export type NotesPanelSection = {
  id: 'yours' | 'sent' | 'agent'
  /** `Yours · 2`, `Agent · 1`. */
  title: string
  rows: AppNoteRow[]
  editable: boolean
  agent: boolean
}

/** What a viewer draws for its notes panel. */
export type NotesPanelView = {
  shown: NotesPanelShown
  /** `Notes on this file`, `Notes from this message`. */
  title: string
  /** Over the title in a message's panel: `Your message, 10:42`. */
  caption: string | null
  /** Every note listed. */
  count: number
  /** The edge tab: shown while the panel is hidden. */
  tab: { shown: boolean; label: string; ariaLabel: string }
  /** Pin: offered off the phone. */
  pin: { shown: boolean; pressed: boolean; label: string }
  hideLabel: string
  sections: NotesPanelSection[]
  selectedNoteId: string | null
  /** `No notes on this file yet.` when there are none. */
  empty: string | null
  /** The line at the foot: notes elsewhere. */
  more: string | null
}

/** The notes a panel lists, and what is said of notes elsewhere. */
export type NotesPanelNotes = {
  /** The composer's notes on this file (the file panel), or the sent message's (a person's message panel). */
  mine: AppNoteRow[]
  /** The agent's notes on this file, or the agent message's on it. */
  agent: AppNoteRow[]
  /** The composer's notes on other files (file panel), or the message's (message panel). */
  elsewhere: number
  /** In an agent message's panel: how many of the person's own notes are on this file. */
  yoursOnFile?: number
}

/** What a panel lists, on a phone or not. */
export type NotesPanelInput = NotesPanelNotes & {
  /** On a phone: no pin, the panel slides over. */
  phone: boolean
}
