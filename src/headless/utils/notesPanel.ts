import { NOTES_EDGE_SWIPE, NOTES_PANEL_TEXT } from './notesPanelConstants'
import { notesPageEntries } from './recordingPages'
import type { AttachmentFile, AttachmentFileNotes } from './attachmentPointingTypes'
import { attachmentDrawnNotes } from './attachmentViewerMarks'
import type {
  NotesPanelEvent,
  NotesPanelInput,
  NotesPanelNotes,
  NotesPanelSection,
  NotesPanelState,
  NotesPanelView,
} from './notesPanelTypes'

/**
 * The one notes panel's next state. The pointer near the edge or the tab reveals it over the file;
 * leaving it hides it again unless pinned; Pin keeps it beside the file. Opening a sent note pins
 * it on that message's notes with the note selected. Pure.
 */
export function nextNotesPanel(state: NotesPanelState, event: NotesPanelEvent): NotesPanelState {
  switch (event.type) {
    case 'reveal':
      return state.shown === 'hidden' ? { ...state, shown: 'revealed' } : state
    case 'hide':
      return state.shown === 'hidden' ? state : { ...state, shown: 'hidden' }
    case 'leave':
      return state.shown === 'revealed' ? { ...state, shown: 'hidden' } : state
    case 'togglePin':
      return { ...state, shown: state.shown === 'pinned' ? 'revealed' : 'pinned' }
    case 'select':
      return state.selectedNoteId === event.noteId
        ? state
        : { ...state, selectedNoteId: event.noteId }
    case 'openMessage':
      return {
        shown: 'pinned',
        focus: { kind: 'message', author: event.author, time: event.time },
        selectedNoteId: event.noteId,
      }
    case 'showFile':
      return { ...state, focus: { kind: 'file' } }
  }
}

function sectionsOf(state: NotesPanelState, input: NotesPanelInput): NotesPanelSection[] {
  const yours = (id: 'yours' | 'sent'): NotesPanelSection => ({
    id,
    title: NOTES_PANEL_TEXT.yours(input.mine.length),
    rows: input.mine,
    editable: id === 'yours',
    agent: false,
  })
  const agent: NotesPanelSection = {
    id: 'agent',
    title: NOTES_PANEL_TEXT.agent(input.agent.length),
    rows: input.agent,
    editable: false,
    agent: true,
  }
  const focus = state.focus
  const all =
    focus.kind === 'file'
      ? [yours('yours'), agent]
      : focus.author === 'agent'
        ? [agent]
        : [yours('sent')]
  const earlier: NotesPanelSection[] =
    focus.kind === 'file' && input.earlier?.length
      ? [
          {
            id: 'earlier',
            title: NOTES_PANEL_TEXT.earlier(input.earlier.length),
            rows: input.earlier,
            editable: false,
            agent: false,
            faded: true,
          },
        ]
      : []
  const pages = input.pages
  return [...all.filter((section) => section.rows.length > 0), ...earlier].map((section) =>
    pages?.visited.length
      ? { ...section, entries: notesPageEntries(section.rows, pages.notes, pages.visited) }
      : section,
  )
}

function moreOf(state: NotesPanelState, input: NotesPanelInput): string | null {
  const focus = state.focus
  if (focus.kind === 'message' && focus.author === 'agent')
    return (input.yoursOnFile ?? 0) > 0 ? NOTES_PANEL_TEXT.yoursFromYourMessage : null
  if (input.elsewhere <= 0) return null
  return focus.kind === 'file'
    ? NOTES_PANEL_TEXT.onOtherFiles(input.elsewhere)
    : NOTES_PANEL_TEXT.moreInMessage(input.elsewhere)
}

/**
 * What a viewer draws for its notes panel: the edge tab with the count while hidden, the panel's
 * title (and the message it is from), its sections (yours editable, a sent message's and the
 * agent's read only), Pin off the phone, the selected note, and the line about notes elsewhere.
 * On a phone a pinned panel slides over instead. Pure.
 */
export function notesPanelView(state: NotesPanelState, input: NotesPanelInput): NotesPanelView {
  const sections = sectionsOf(state, input)
  const count = sections
    .filter((section) => !section.faded)
    .reduce((sum, section) => sum + section.rows.length, 0)
  const shown = input.phone && state.shown === 'pinned' ? 'revealed' : state.shown
  const focus = state.focus
  return {
    shown,
    title: focus.kind === 'file' ? NOTES_PANEL_TEXT.onFile : NOTES_PANEL_TEXT.fromMessage,
    caption:
      focus.kind === 'file'
        ? null
        : focus.author === 'agent'
          ? NOTES_PANEL_TEXT.agentMessage(focus.time)
          : NOTES_PANEL_TEXT.yourMessage(focus.time),
    count,
    tab: {
      shown: shown === 'hidden',
      label: NOTES_PANEL_TEXT.tab,
      ariaLabel: NOTES_PANEL_TEXT.tabLabel(count),
    },
    pin: {
      shown: !input.phone,
      pressed: shown === 'pinned',
      label: shown === 'pinned' ? NOTES_PANEL_TEXT.unpin : NOTES_PANEL_TEXT.pin,
    },
    hideLabel: NOTES_PANEL_TEXT.hide,
    sections,
    selectedNoteId: state.selectedNoteId,
    empty: sections.length === 0 ? NOTES_PANEL_TEXT.empty : null,
    more: moreOf(state, input),
  }
}

/**
 * A move the notes' edge swipe takes from whatever is under it: it began at the right edge and goes
 * left, far enough to be no tap and more left than up or down, so taps and scrolls stay put. Pure.
 */
export function attachmentEdgeSwipeClaims(
  startX: number,
  dx: number,
  dy: number,
  width: number,
): boolean {
  return (
    width > 0 &&
    startX >= width - NOTES_EDGE_SWIPE.edgePx &&
    -dx >= NOTES_EDGE_SWIPE.claimPx &&
    Math.abs(dx) > Math.abs(dy)
  )
}

/** A swipe that began at the right edge and went far enough left opens the notes. Pure. */
export function attachmentEdgeSwipeOpens(startX: number, dx: number, width: number): boolean {
  return (
    width > 0 && startX >= width - NOTES_EDGE_SWIPE.edgePx && -dx >= NOTES_EDGE_SWIPE.distancePx
  )
}

/** A swipe right across the slid-over notes, far enough and more across than down, hides them. Pure. */
export function notesSwipeHides(dx: number, dy: number): boolean {
  return dx >= NOTES_EDGE_SWIPE.distancePx && Math.abs(dx) > Math.abs(dy)
}

/**
 * What a viewer's notes panel lists: a sent message's own notes when one opened it, else the
 * file's (the composer's, the agent's, and those already sent while pointing again); on a
 * recording of the in-app browser, the pages it visited between them. Pure.
 */
export function attachmentNotesPanelNotes(
  fileNotes: AttachmentFileNotes,
  attachment: AttachmentFile,
  message?: NotesPanelNotes,
): NotesPanelNotes {
  const visited = attachment.pagesVisited
  const pages = visited?.length
    ? { pages: { visited, notes: attachmentDrawnNotes(fileNotes) } }
    : {}
  if (message) return { ...message, ...pages }
  return {
    mine: fileNotes.mine,
    agent: fileNotes.agent,
    elsewhere: fileNotes.elsewhere,
    ...(fileNotes.earlier ? { earlier: fileNotes.earlier.rows } : {}),
    ...pages,
  }
}
