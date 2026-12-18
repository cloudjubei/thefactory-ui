import type { ChatAppNoteTarget, ChatRecordingPageChange } from 'thefactory-tools/types'
import { appNoteSourceLabel, appNoteTargetLabel, recordingPageAt } from 'thefactory-tools/utils'
import type { AppNote, AppNoteRow } from './appNotesTypes'
import { RECORDING_PAGES_TEXT } from './recordingPagesConstants'
import type { NotesPageEntry, RecordingPageBlock } from './recordingPagesTypes'

/** A page a recording visited as people name it: its title, else its short address. Pure. */
export function recordingPageName(page: { url: string; title?: string }): string {
  return page.title?.trim() || appNoteSourceLabel({ kind: 'website', url: page.url })
}

function pageAddress(page: { url: string }): string {
  return appNoteSourceLabel({ kind: 'website', url: page.url })
}

/**
 * The strip under a recording's scrubber: one block a page visited, as long as the visit, the page
 * showing at `timeSec` current. Visits at or past the clip's end are left out. Pure.
 */
export function recordingPageStrip(
  pages: readonly ChatRecordingPageChange[],
  durationSec: number,
  timeSec: number,
): RecordingPageBlock[] {
  if (durationSec <= 0) return []
  const shown = pages.filter((page) => page.timeSec < durationSec)
  return shown.map((page, index) => {
    const startSec = index === 0 ? 0 : page.timeSec
    const endSec = Math.min(shown[index + 1]?.timeSec ?? durationSec, durationSec)
    const label = recordingPageName(page)
    const address = pageAddress(page)
    return {
      key: `${index}-${page.timeSec}`,
      label,
      title: label === address ? label : RECORDING_PAGES_TEXT.blockTitle(label, address),
      startSec,
      endSec,
      at: startSec / durationSec,
      width: (endSec - startSec) / durationSec,
      current: timeSec >= startSec && (timeSec < endSec || index === shown.length - 1),
    }
  })
}

/** A moment with the page the recording showed then; any other target, or no page then, as it is. Pure. */
export function momentWithPage(
  target: ChatAppNoteTarget,
  pages: readonly ChatRecordingPageChange[] | undefined,
): ChatAppNoteTarget {
  if (target.kind !== 'moment' || !pages?.length) return target
  const page = recordingPageAt(pages, target.timeSec)
  return page ? { ...target, page } : target
}

function momentOf(note: AppNote | undefined): number | undefined {
  const first = note?.targets[0]
  return first?.kind === 'moment' ? first.timeSec : undefined
}

/**
 * A notes list with the pages visited: a line for each page where the recording went to it, between
 * the rows of the moments around it; rows with no moment follow. Nothing without pages. Pure.
 */
export function notesPageEntries(
  rows: readonly AppNoteRow[],
  notes: readonly AppNote[],
  pages: readonly ChatRecordingPageChange[],
): NotesPageEntry[] {
  if (!pages.length) return []
  const byId = new Map(notes.map((note) => [note.id, note]))
  const timed = rows.map((row) => ({ row, sec: momentOf(byId.get(row.id)) }))
  const lines = pages.map((page, index) => ({
    sec: page.timeSec,
    entry: {
      kind: 'page' as const,
      key: `page-${index}-${page.timeSec}`,
      time: appNoteTargetLabel({ kind: 'moment', timeSec: page.timeSec }),
      name: recordingPageName(page),
      address: pageAddress(page),
    },
  }))
  const placed = [
    ...lines.map((line, order) => ({ sec: line.sec, order, entry: line.entry as NotesPageEntry })),
    ...timed
      .filter((item) => item.sec !== undefined)
      .map((item, order) => ({
        sec: item.sec!,
        order: lines.length + order,
        entry: { kind: 'note' as const, row: item.row },
      })),
  ].sort((a, b) => a.sec - b.sec || a.order - b.order)
  return [
    ...placed.map((item) => item.entry),
    ...timed
      .filter((item) => item.sec === undefined)
      .map((item) => ({ kind: 'note' as const, row: item.row })),
  ]
}
