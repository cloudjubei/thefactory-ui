import { APP_NOTE_CHANGE_ACTIONS } from './appNotesConstants'
import type { AppNote, AppNoteChange, LiveAgentAppNotes } from './appNotesTypes'

const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

/**
 * A `chats:app-note` for the chat under `chatKey`, as a change with the page that still shows the
 * note, in whichever of the chat's projects it is; `null` for another chat or a malformed event.
 */
export function appNoteChangeFor(data: unknown, chatKey: string): AppNoteChange | null {
  const event = record(data)
  if (!event || event.chatKey !== chatKey) return null
  if (typeof event.action !== 'string' || !APP_NOTE_CHANGE_ACTIONS.includes(event.action))
    return null
  const note = record(event.note)
  if (!note || typeof note.id !== 'string') return null
  const { projectId, sessionId } = event
  return {
    action: event.action as AppNoteChange['action'],
    note: note as AppNote,
    ...(typeof projectId === 'string' && typeof sessionId === 'string'
      ? { page: { projectId, sessionId } }
      : {}),
  }
}

/**
 * The live notes after one change: an agent's note added or changed is kept by id, a removed one
 * dropped and remembered. A shown note and a person's note change nothing.
 */
export function withAppNoteChange(
  live: LiveAgentAppNotes,
  change: AppNoteChange,
): LiveAgentAppNotes {
  const { action, note } = change
  if (action === 'removed') {
    const changed = new Map(live.changed)
    changed.delete(note.id)
    return { changed, removed: new Set(live.removed).add(note.id) }
  }
  if (action === 'shown' || note.author !== 'agent') return live
  const removed = new Set(live.removed)
  removed.delete(note.id)
  return { changed: new Map(live.changed).set(note.id, note), removed }
}

/**
 * The agent's notes to show: those on its stored replies, changed or left out as the socket said
 * since, then the ones it added that no reply holds yet.
 */
export function liveAgentAppNotes(
  stored: readonly AppNote[],
  live: LiveAgentAppNotes,
): readonly AppNote[] {
  if (live.changed.size === 0 && live.removed.size === 0) return stored
  const held = new Set(stored.map((note) => note.id))
  return [
    ...stored.flatMap((note) =>
      live.removed.has(note.id) ? [] : [live.changed.get(note.id) ?? note],
    ),
    ...[...live.changed.values()].filter((note) => !held.has(note.id)),
  ]
}

/**
 * The agent's notes to show, reply by reply: each stored reply's notes changed or left out as the
 * socket said since (a reply left with none dropped), then the ones it added that no reply holds yet, as the reply being written.
 */
export function liveAgentAppNoteReplies(
  stored: readonly (readonly AppNote[])[],
  live: LiveAgentAppNotes,
): readonly (readonly AppNote[])[] {
  if (live.changed.size === 0 && live.removed.size === 0) return stored
  const held = new Set(stored.flatMap((reply) => reply.map((note) => note.id)))
  const added = [...live.changed.values()].filter((note) => !held.has(note.id))
  const replies = stored
    .map((reply) =>
      reply.flatMap((note) =>
        live.removed.has(note.id) ? [] : [live.changed.get(note.id) ?? note],
      ),
    )
    .filter((reply) => reply.length > 0)
  return added.length > 0 ? [...replies, added] : replies
}
