import type { ChatDiscardNote } from '../api/generated'
import { parseUnifiedDiffAnnotated, type ParsedDiffLine } from './diffAnnotate'
import { DISCARD_NOTES_COPY as COPY } from './discardNotesConstants'
import type { DiffLineNote, FileDiscardNotes, LooseDiscardNote } from './discardNotesTypes'

const withoutBreak = (line: string): string => line.replace(/\r?\n$/, '')

/** How many lines of discarded changes are still there and how many edits went out with them, in a few words; `undefined` when nothing is left to look at. Pure. */
export function discardNotesLabel(
  notes: readonly ChatDiscardNote[] | undefined,
): string | undefined {
  const open = (notes ?? []).filter((n) => n.chosenAt === undefined)
  const left = open.filter((n) => n.kind === 'left').reduce((sum, n) => sum + n.now.length, 0)
  const out = open.filter((n) => n.kind === 'out').length
  const parts = [...(left > 0 ? [COPY.left(left)] : []), ...(out > 0 ? [COPY.out(out)] : [])]
  return parts.length > 0 ? parts.join(' · ') : undefined
}

function diffLineNoteOf(note: ChatDiscardNote): DiffLineNote {
  const isLeft = note.kind === 'left'
  const { id, at, now, other } = note
  return {
    id,
    under: at + now.length - 1,
    ...(isLeft ? { from: at } : {}),
    gone: isLeft ? [] : other.map(withoutBreak),
    text: isLeft ? COPY.leftLine : COPY.outLine,
    action: isLeft ? COPY.remove : COPY.putBack,
  }
}

function looseNoteOf(note: ChatDiscardNote): LooseDiscardNote {
  const { id, kind, path, at, now, other } = note
  if (note.chosenAt !== undefined) {
    const text = kind === 'left' ? COPY.removed(path, other.length) : COPY.restored(path)
    return { id, text, action: COPY.undo }
  }
  const [text, lines, action] =
    kind === 'left'
      ? [COPY.leftIn(path, at), now, COPY.remove]
      : [COPY.outOf(path, at), other, COPY.putBack]
  const code = lines.map(withoutBreak).join('\n').trim()
  return { id, text, ...(code ? { code } : {}), action }
}

/**
 * The places a discard left behind, put where the person sees them: at their
 * line of a file's diff when it shows that line, else in a list of their own,
 * where the decided ones are too, to be undone. Pure.
 */
export function withDiscardNotes<F extends { path: string; patch?: string | undefined }>(
  files: readonly F[],
  notes: readonly ChatDiscardNote[] | undefined,
): { files: (F & { discardNotes?: FileDiscardNotes })[]; loose: LooseDiscardNote[] } {
  if (!notes || notes.length === 0) return { files: [...files], loose: [] }
  const placed = new Set<string>()
  const noted = files.map((file) => {
    const open = notes.filter((n) => n.path === file.path && n.chosenAt === undefined)
    if (open.length === 0) return file
    const shown = new Set(
      parseUnifiedDiffAnnotated(file.patch).flatMap((h) => h.lines.map((l) => l.newLine)),
    )
    const here = open.filter((n) => shown.has(diffLineNoteOf(n).under))
    here.forEach((n) => placed.add(n.id))
    return {
      ...file,
      discardNotes: { label: discardNotesLabel(open)!, lines: here.map(diffLineNoteOf) },
    }
  })
  return { files: noted, loose: notes.filter((n) => !placed.has(n.id)).map(looseNoteOf) }
}

/** Whether a line of a diff is one a note is about. Pure. */
export function isNotedDiffLine(
  line: Pick<ParsedDiffLine, 'newLine' | 'type'>,
  notes: readonly DiffLineNote[],
): boolean {
  const { newLine } = line
  return (
    newLine !== undefined &&
    line.type !== 'del' &&
    notes.some((n) => n.from !== undefined && n.from <= newLine && newLine <= n.under)
  )
}

/** The notes that stand under a line of a diff. Pure. */
export function diffNotesUnder(
  line: Pick<ParsedDiffLine, 'newLine' | 'type'>,
  notes: readonly DiffLineNote[],
): DiffLineNote[] {
  return line.type === 'del' || line.newLine === undefined
    ? []
    : notes.filter((n) => n.under === line.newLine)
}

/** The notes with the one named decided the other way, as it will stand once the change is made. Pure. */
export function withDiscardNoteChosen(
  notes: readonly ChatDiscardNote[],
  noteId: string,
  now: number,
): ChatDiscardNote[] {
  return notes.map((note) => {
    if (note.id !== noteId) return note
    const { chosenAt, ...rest } = note
    return {
      ...rest,
      now: note.other,
      other: note.now,
      ...(chosenAt === undefined ? { chosenAt: now } : {}),
    }
  })
}
