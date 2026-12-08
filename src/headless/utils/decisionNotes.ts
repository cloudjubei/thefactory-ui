import { findReferences, formatReference } from 'thefactory-tools/utils'
import type { ChatReference } from 'thefactory-tools/types'
import { DECISION_NOTE_COPY } from './decisionNotesConstants'
import type {
  DecisionNoteProposal,
  DecisionReplaced,
  ListedNote,
  NoteListRow,
  ReplacesOwner,
  ReplacesRead,
} from './decisionNotesTypes'

const isReplaced = (note: ListedNote): boolean => (note.supersededBy?.length ?? 0) > 0

const isDecision = (note: ListedNote): boolean => note.purpose === 'decision'

/**
 * The notes list as it reads: the notes in force, active decisions first, each
 * decision holding what it replaces — the notes it replaces, in its own order,
 * and any file path. A replaced note is listed under its decisions only. Pure.
 */
export function noteListRows<N extends ListedNote>(notes: readonly N[]): NoteListRow<N>[] {
  const byId = new Map(notes.map((n) => [n.id, n]))
  const shown = notes.filter((n) => !isReplaced(n))
  const ordered = [...shown.filter(isDecision), ...shown.filter((n) => !isDecision(n))]
  return ordered.map((note) => ({
    note,
    replaces: isDecision(note)
      ? (note.supersedes ?? []).flatMap((target): DecisionReplaced<N>[] => {
          const replaced = byId.get(target)
          if (!replaced) return [{ kind: 'file', path: target }]
          return replaced.supersededBy?.includes(note.id) ? [{ kind: 'note', note: replaced }] : []
        })
      : [],
  }))
}

/** The decision whose fold holds the note, so a link to a replaced note opens it. Pure. */
export function decisionHolding(
  rows: readonly NoteListRow[],
  noteId: string | undefined,
): string | undefined {
  if (!noteId) return undefined
  return rows.find((row) => row.replaces.some((r) => r.kind === 'note' && r.note.id === noteId))
    ?.note.id
}

/**
 * A decision's `supersedes` as its Replaces field holds it: a note of the same
 * owner as its `&` token, anything else as an `@` file. Pure.
 */
export function supersedesAsText(
  supersedes: readonly string[] | undefined,
  owner: ReplacesOwner,
  noteIds: ReadonlySet<string>,
): string {
  return (supersedes ?? [])
    .map((target) => {
      const reference: ChatReference = !noteIds.has(target)
        ? { kind: 'file', path: target }
        : owner.kind === 'group'
          ? { kind: 'groupNote', groupId: owner.groupId, noteId: target }
          : { kind: 'note', noteId: target }
      return formatReference(reference)
    })
    .join(' ')
}

function leftover(text: string, spans: readonly { start: number; end: number }[]): string {
  let out = ''
  let at = 0
  for (const { start, end } of spans) {
    out += text.slice(at, start)
    at = end
  }
  return (out + text.slice(at)).trim()
}

function readReplaces(text: string, typedAllowed: boolean): ReplacesRead {
  const found = findReferences(text)
  if (leftover(text, found) !== '') return { error: DECISION_NOTE_COPY.replacesOnlyRefs }
  const supersedes: string[] = []
  for (const token of found) {
    if (token.type === 'typed') {
      if (token.typed.kind !== 'handle' && token.typed.kind !== 'groupHandle') {
        return { error: DECISION_NOTE_COPY.replacesOnlyRefs }
      }
      if (!typedAllowed) return { error: DECISION_NOTE_COPY.noSuchNote(token.raw) }
      continue
    }
    const reference = token.reference
    const target =
      reference.kind === 'note' || reference.kind === 'groupNote'
        ? reference.noteId
        : reference.kind === 'file'
          ? reference.projectId
            ? `${reference.projectId}:${reference.path}`
            : reference.path
          : undefined
    if (target === undefined) return { error: DECISION_NOTE_COPY.replacesOnlyRefs }
    if (!supersedes.includes(target)) supersedes.push(target)
  }
  return { supersedes }
}

/** A saved Replaces field read into `supersedes`; a note name that found no note is refused. Pure. */
export function readReplacesText(text: string): ReplacesRead {
  return readReplaces(text, false)
}

/** What is wrong with a Replaces field as typed, a note name not yet looked up allowed. Pure. */
export function replacesTextProblem(text: string): string | undefined {
  const read = readReplaces(text, true)
  return 'error' in read ? read.error : undefined
}

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined

/** A `proposeDecisionNote` call's arguments as its card reads them. Pure. */
export function decisionNoteProposal(args: Record<string, unknown>): DecisionNoteProposal {
  const given = typeof args.supersedes === 'string' ? [args.supersedes] : args.supersedes
  const supersedes = Array.isArray(given)
    ? [...new Set(given.flatMap((s) => (typeof s === 'string' && s.trim() ? [s.trim()] : [])))]
    : []
  const description = text(args.description)
  const groupId = text(args.groupId)
  return {
    label: text(args.label) ?? '',
    value: text(args.value) ?? '',
    ...(description ? { description } : {}),
    supersedes,
    ...(groupId ? { groupId } : {}),
  }
}

/**
 * What approving a proposed decision sends: the replaced notes and files the
 * person left ticked, in the agent's order — or nothing when all stay ticked. Pure.
 */
export function decisionNoteSupersedesMetadata(
  proposed: readonly string[],
  kept: ReadonlySet<string>,
): { args: { supersedes: string[] } } | undefined {
  const supersedes = proposed.filter((target) => kept.has(target))
  return supersedes.length === proposed.length ? undefined : { args: { supersedes } }
}
