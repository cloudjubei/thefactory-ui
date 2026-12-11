import { appNoteRect, appPageMarks } from './appNotes'
import type { AppNote, AppPageMark } from './appNotesTypes'
import { viewBoxOf } from './remoteBrowser'
import type { RemoteBrowserBox, RemoteBrowserState } from './remoteBrowserTypes'

/**
 * The chat's notes on the shown website as the view draws them, numbered as their rows over the
 * whole chat: one the browser placed where it was taken, scrolled as the page is now; any other (an
 * agent's) at its own place in the page as it is now. Notes made on the app or on another page stay
 * off.
 */
export function remoteBrowserMarks(
  state: RemoteBrowserState,
  notes: readonly AppNote[],
  fit: RemoteBrowserBox,
): AppPageMark[] {
  const metadata = state.frame?.metadata
  if (!metadata) return []
  const known = new Map([...state.placed, ...state.notes].map((note) => [note.id, note]))
  const now = { x: metadata.scrollOffsetX, y: metadata.scrollOffsetY }
  return appPageMarks(notes, (note) => {
    if (note.source?.kind !== 'website' || !onPage(note, state.address)) return null
    const kept = known.get(note.id)
    if (kept) return viewBoxOf(kept.box, kept.scroll, metadata, fit)
    const rect = appNoteRect(note)
    return rect ? viewBoxOf(rect, now, metadata, fit) : null
  })
}

function onPage(note: AppNote, address: string): boolean {
  const url = note.source && 'url' in note.source ? note.source.url : undefined
  return !url || !address || pageOf(url) === pageOf(address)
}

function pageOf(url: string): string {
  try {
    const parsed = new URL(url)
    return `${parsed.host}${parsed.pathname.replace(/\/+$/, '')}`
  } catch {
    return url
  }
}
