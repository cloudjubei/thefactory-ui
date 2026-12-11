import { APP_NOTE_TEXT } from '../../../../headless/utils/appNotesConstants'
import type { AppNote } from '../../../../headless/utils/appNotesTypes'
import { ATTACHMENT_POINTING_TEXT } from '../../../../headless/utils/attachmentPointingConstants'
import type { PageRotation } from '../../../../headless/utils/attachmentPointingTypes'
import { ATTACHMENT_TAB_SPACES } from './attachmentViewerConstants'
import type { MarkdownOutlineEntry } from '../../../../headless/utils/markdownBlocksTypes'
import type { AttachmentDrawnNote, AttachmentOutlineCount } from './attachmentViewerTypes'

type Size = { width: number; height: number }

/** The largest size of `natural`'s shape inside `room`, never larger than `natural` itself. Pure. */
export function attachmentContainSize(room: Size, natural: Size): Size {
  if (natural.width <= 0 || natural.height <= 0 || room.width <= 0 || room.height <= 0)
    return { width: 0, height: 0 }
  const scale = Math.min(room.width / natural.width, room.height / natural.height, 1)
  return { width: natural.width * scale, height: natural.height * scale }
}

/** A page's size once turned a quarter or three. Pure. */
export function attachmentTurnedSize(size: Size, rotation: PageRotation): Size {
  return rotation === 90 || rotation === 270 ? { width: size.height, height: size.width } : size
}

/** The lines in view of a column of rows: first and last, 1-based, within the document. Pure. */
export function attachmentLinesInView(
  scrollTop: number,
  viewHeight: number,
  lineHeight: number,
  lineCount: number,
): { from: number; to: number } {
  if (lineCount < 1 || lineHeight <= 0) return { from: 1, to: 1 }
  const from = Math.min(Math.max(Math.floor(scrollTop / lineHeight) + 1, 1), lineCount)
  const to = Math.min(Math.max(Math.ceil((scrollTop + viewHeight) / lineHeight), from), lineCount)
  return { from, to }
}

/**
 * Each heading of a Markdown file's outline with how many notes start under it: from its line to
 * the line before the next heading. Notes above the first heading count under none. Pure.
 */
export function attachmentOutlineNoteCounts(
  outline: readonly MarkdownOutlineEntry[],
  notes: readonly AppNote[],
): AttachmentOutlineCount[] {
  const starts = notes.flatMap((note) => {
    const first = note.targets[0]
    return first?.kind === 'lines' ? [first.startLine] : []
  })
  return outline.map((entry, index) => {
    const end = outline[index + 1]?.line ?? Number.POSITIVE_INFINITY
    return {
      ...entry,
      notes: starts.filter((line) => line >= entry.line && line < end).length,
    }
  })
}

const NO_BREAK_SPACE = '\u00a0'

/**
 * A line as the viewer draws it: its indent kept as spaces that never collapse (a tab as
 * `ATTACHMENT_TAB_SPACES` of them), so code keeps its shape on one line. Pure.
 */
export function attachmentLineShown(line: string): string {
  const indent = /^[ \t]*/.exec(line)?.[0] ?? ''
  const spaces = [...indent]
    .map((char) => (char === '\t' ? NO_BREAK_SPACE.repeat(ATTACHMENT_TAB_SPACES) : NO_BREAK_SPACE))
    .join('')
  return spaces + line.slice(indent.length)
}

/** What a note's tick by the scrollbar is called: the note it shows, by its badge. Pure. */
export function attachmentTickLabel(drawn: readonly AttachmentDrawnNote[], noteId: string): string {
  const one = drawn.find((entry) => entry.note.id === noteId)
  if (!one) return APP_NOTE_TEXT.showOnPage
  return one.agent
    ? ATTACHMENT_POINTING_TEXT.showAgentNote(Number(one.badge))
    : ATTACHMENT_POINTING_TEXT.showNote(Number(one.badge))
}
