import { chatAppNoteOfVideoMark } from 'thefactory-tools/utils'
import {
  CHAT_DRAFT_RETIRED_MARKS_FIELD,
  CHAT_DRAFT_MARK_NOTE_ID_PREFIX,
} from './chatDraftConstants'
import type { AppNote } from './appNotesTypes'

const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

function nextMarkId(taken: Set<string>): string {
  let n = 1
  while (taken.has(`${CHAT_DRAFT_MARK_NOTE_ID_PREFIX}${n}`)) n += 1
  const id = `${CHAT_DRAFT_MARK_NOTE_ID_PREFIX}${n}`
  taken.add(id)
  return id
}

function withMarksAsNotes(entry: Record<string, unknown>): Record<string, unknown> {
  if (!(CHAT_DRAFT_RETIRED_MARKS_FIELD in entry)) return entry
  const { [CHAT_DRAFT_RETIRED_MARKS_FIELD]: marks, ...rest } = entry
  const kept = Array.isArray(rest.appNotes) ? [...(rest.appNotes as unknown[])] : []
  const taken = new Set(
    kept.flatMap((note) => {
      const id = record(note)?.id
      return typeof id === 'string' ? [id] : []
    }),
  )
  const made: AppNote[] = (Array.isArray(marks) ? marks : []).flatMap((mark) => {
    const note = chatAppNoteOfVideoMark(mark, '', '')
    return note ? [{ ...note, id: nextMarkId(taken) }] : []
  })
  const notes = [...kept, ...made]
  return notes.length > 0 ? { ...rest, appNotes: notes } : rest
}

/**
 * A stored chat draft with the moments it marked on videos, in the composer and in each queued
 * message, turned into moment notes on their video (made by the person, as a Mark, with no
 * picture: the backend makes it on send), and the retired `videoMarks` field gone. A mark that
 * cannot be a note is dropped; a value with no marks comes back as it was. Pure.
 */
export function chatDraftWithMarksAsNotes(raw: unknown): unknown {
  const stored = record(raw)
  if (!stored) return raw
  const pending = Array.isArray(stored.pending)
    ? stored.pending.map((entry) => {
        const item = record(entry)
        return item ? withMarksAsNotes(item) : entry
      })
    : stored.pending
  const changed =
    CHAT_DRAFT_RETIRED_MARKS_FIELD in stored ||
    (Array.isArray(stored.pending) &&
      (pending as unknown[]).some((entry, index) => entry !== (stored.pending as unknown[])[index]))
  if (!changed) return raw
  const migrated = withMarksAsNotes(stored)
  return Array.isArray(stored.pending) ? { ...migrated, pending } : migrated
}
