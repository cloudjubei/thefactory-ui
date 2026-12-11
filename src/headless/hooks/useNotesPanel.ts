import { useEffect, useMemo, useReducer, useRef } from 'react'
import { nextNotesPanel, notesPanelView } from '../utils/notesPanel'
import { NOTES_PANEL_START } from '../utils/notesPanelConstants'
import type {
  NotesPanelEvent,
  NotesPanelInput,
  NotesPanelState,
  NotesPanelView,
} from '../utils/notesPanelTypes'

export type UseNotesPanel = {
  view: NotesPanelView
  /** The pointer came near the edge, or the tab was pressed. */
  reveal: () => void
  /** Close, a tap on the file or a swipe back. */
  hide: () => void
  /** The pointer left the revealed panel: it slides away unless pinned. */
  leave: () => void
  togglePin: () => void
  select: (noteId: string | null) => void
  /** Opens one sent message's notes on the file, pinned, the note selected. */
  openMessage: (author: 'person' | 'agent', time: string, noteId: string) => void
  /** Back to every note on the file. */
  showFile: () => void
}

/** The one notes panel of an open viewer, from where it starts (a sent note opens it pinned). */
export function useNotesPanel(
  input: NotesPanelInput,
  start: NotesPanelState = NOTES_PANEL_START,
): UseNotesPanel {
  const [state, send] = useReducer(
    (now: NotesPanelState, event: NotesPanelEvent) => nextNotesPanel(now, event),
    start,
  )
  const view = useMemo(() => notesPanelView(state, input), [state, input])
  return useMemo(
    () => ({
      view,
      reveal: () => send({ type: 'reveal' }),
      hide: () => send({ type: 'hide' }),
      leave: () => send({ type: 'leave' }),
      togglePin: () => send({ type: 'togglePin' }),
      select: (noteId) => send({ type: 'select', noteId }),
      openMessage: (author, time, noteId) => send({ type: 'openMessage', author, time, noteId }),
      showFile: () => send({ type: 'showFile' }),
    }),
    [view],
  )
}

/**
 * Selects in the panel each note shown on the file (a flag, a tick, the agent showing one), so its
 * row names the note shown now.
 */
export function useNotesPanelShownNote(
  panel: Pick<UseNotesPanel, 'select'>,
  shownNow: string | null,
): void {
  const select = useRef(panel.select)
  select.current = panel.select
  useEffect(() => {
    if (shownNow) select.current(shownNow)
  }, [shownNow])
}
