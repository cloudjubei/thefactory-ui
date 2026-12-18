import type { NotesPanelState } from './notesPanelTypes'

/** A viewer opens with its notes behind the edge tab, listing every note on the file. */
export const NOTES_PANEL_START: NotesPanelState = {
  shown: 'hidden',
  focus: { kind: 'file' },
  selectedNoteId: null,
}

export const NOTES_PANEL_TEXT = {
  tab: 'Notes',
  tabLabel: (count: number) => `Show the notes (${count})`,
  onFile: 'Notes on this file',
  fromMessage: 'Notes from this message',
  yourMessage: (time: string) => `Your message, ${time}`,
  agentMessage: (time: string) => `Agent’s message, ${time}`,
  yours: (count: number) => `Yours · ${count}`,
  agent: (count: number) => `Agent · ${count}`,
  earlier: (count: number) => `Earlier · ${count}`,
  pin: 'Pin the notes',
  unpin: 'Unpin the notes',
  hide: 'Hide the notes',
  showIt: 'Show it',
  empty: 'No notes on this file yet.',
  onOtherFiles: (count: number) =>
    count === 1
      ? '1 note on another file, in the chat'
      : `${count} notes on other files, in the chat`,
  moreInMessage: (count: number) =>
    count === 1
      ? 'This message has 1 more note, on another file'
      : `This message has ${count} more notes, on other files`,
  yoursFromYourMessage: 'Your notes on this file: open them from your message',
} as const

/**
 * A swipe opens the notes when it starts this near the right edge and travels this far left; it
 * takes the touch from what is under it only once it moved `claimPx` left.
 */
export const NOTES_EDGE_SWIPE = { edgePx: 28, distancePx: 48, claimPx: 10 } as const
