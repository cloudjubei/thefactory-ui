import type { ChatAppNoteTarget } from 'thefactory-tools/types'
import type { AppNote, AppPageMark, AttachmentPlace } from './appNotesTypes'
import type {
  AttachmentFileNotes,
  AttachmentPointingAdapter,
  AttachmentViewerKind,
  ShownMedia,
} from './attachmentPointingTypes'
import type { RemoteBrowserAgentActivity } from './remoteBrowserTypes'

/**
 * The notes a viewer draws over the media at the place it shows (a page, a moment, the image):
 * each with the badge its row reads (the composer's number, or the agent's among its own reply's),
 * as boxes in the viewer's own pixels; the notes already sent come after, dimmed. None until the media has a size. Pure.
 */
export function attachmentMarksOf(
  notes: AttachmentFileNotes,
  adapter: AttachmentPointingAdapter | undefined,
  place: AttachmentPlace,
  shown: ShownMedia,
): AppPageMark[] {
  if (!adapter || shown.drawnWidth <= 0 || shown.drawnHeight <= 0) return []
  const rows = new Map([...notes.mine, ...notes.agent].map((row) => [row.id, row]))
  const earlierRows = new Map((notes.earlier?.rows ?? []).map((row) => [row.id, row]))
  return attachmentDrawnNotes(notes).flatMap((note) => {
    const earlier = earlierRows.get(note.id)
    const row = rows.get(note.id) ?? earlier
    if (!row) return []
    return note.targets.flatMap((target) => {
      const box = adapter.boxOf(target, place, shown)
      return box
        ? [
            {
              id: note.id,
              badge: String(row.number),
              agent: row.agent,
              kind: target.kind === 'element' ? ('element' as const) : ('area' as const),
              box,
              ...(earlier ? { dimmed: true as const } : {}),
            },
          ]
        : []
    })
  })
}

/** Every note a viewer draws on the file: the new ones, then those already sent (dimmed). Pure. */
export function attachmentDrawnNotes(notes: AttachmentFileNotes): AppNote[] {
  return [...notes.drawn, ...(notes.earlier?.drawn ?? [])]
}

/**
 * What the agent acts on in a file, as a note target the viewer draws for a beat: its box on a
 * page, a frame at its moment or the image. None when it gives no box with room, or on lines and
 * HTML pages, which show it otherwise. Pure.
 */
export function attachmentActivityTarget(
  activity: Pick<RemoteBrowserAgentActivity, 'rect'>,
  viewer: AttachmentViewerKind,
): ChatAppNoteTarget | undefined {
  const at = activity.rect
  if (!at || at.width <= 0 || at.height <= 0) return undefined
  const box = { x: at.x, y: at.y, width: at.width, height: at.height }
  if (viewer === 'pages' && at.page !== undefined)
    return { kind: 'area', page: at.page, rect: { ...box, space: 'page-pt' } }
  if (viewer === 'video' && at.timeSec !== undefined)
    return { kind: 'moment', timeSec: at.timeSec, rect: { ...box, space: 'media-px' } }
  if (viewer === 'image') return { kind: 'area', rect: { ...box, space: 'media-px' } }
  return undefined
}
