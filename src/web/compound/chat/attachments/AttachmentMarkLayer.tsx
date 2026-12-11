import { useRef, useState, type PointerEvent } from 'react'
import type { AttachmentPointing } from '../../../../headless/hooks/useAttachmentPointing'
import { APP_NOTE_MIN_MARK_PX } from '../../../../headless/utils/appNotesConstants'
import type { AttachmentPlace } from '../../../../headless/utils/appNotesTypes'
import { attachmentWholeTarget } from '../../../../headless/utils/attachmentPointing'
import type {
  AttachmentPointingAdapter,
  ShownMedia,
  ViewBox,
} from '../../../../headless/utils/attachmentPointingTypes'
import {
  attachmentActivityTarget,
  attachmentMarksOf,
} from '../../../../headless/utils/attachmentViewerMarks'
import AppPageNotes from '../AppPageNotes'
import NoteForAgentPopover from '../NoteForAgentPopover'

export type AttachmentMarkLayerProps = {
  pointing: AttachmentPointing
  /** The media as drawn under this layer. */
  shown: ShownMedia
  /** The place this layer shows: one page of a document, else the viewer's place. */
  place: AttachmentPlace
  /** Beside the note box's title: `PDF · page 2 of 4`. */
  where: string
  /** How boxes become targets here, when not the file's own (an HTML page's viewport). */
  adapter?: AttachmentPointingAdapter
}

type Point = { x: number; y: number }

const boxOf = (a: Point, b: Point): ViewBox => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  width: Math.abs(a.x - b.x),
  height: Math.abs(a.y - b.y),
})

function samePlace(pointing: AttachmentPointing, place: AttachmentPlace): boolean {
  const target = pointing.draft?.target
  if (!target) return false
  if (pointing.attachment.viewer !== 'pages') return true
  return target.kind === 'area' && target.page === place.page
}

/**
 * Over an image, a video frame or a document page: the notes made there (the person's and the
 * agent's, numbered as their rows), the agent's box for a beat while it acts, and, in Mark or
 * Capture, a drag across the media that asks for the note beside it. A press with no drag takes
 * the whole frame or page where that makes a note (Capture, a video's moment).
 */
export default function AttachmentMarkLayer({
  pointing,
  shown,
  place,
  where,
  adapter: givenAdapter,
}: AttachmentMarkLayerProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const draftRef = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<{ from: Point; to: Point } | null>(null)
  const { attachment, mode, draft } = pointing
  const adapter = givenAdapter ?? pointing.adapter
  const drawing = (mode === 'mark' || mode === 'capture') && !!adapter
  const marks = attachmentMarksOf(pointing.notes, adapter, place, shown)
  const activity = pointing.agentActivity
    ? attachmentActivityTarget(pointing.agentActivity, attachment.viewer)
    : undefined
  const activityBox = activity && adapter ? adapter.boxOf(activity, place, shown) : undefined
  const whole: ViewBox = { x: 0, y: 0, width: shown.drawnWidth, height: shown.drawnHeight }
  const draftHere = samePlace(pointing, place)
  const draftBox =
    draft && draftHere && adapter ? (adapter.boxOf(draft.target, place, shown) ?? whole) : null

  const pointOf = (event: PointerEvent<HTMLDivElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: Math.min(Math.max(event.clientX - rect.left, 0), rect.width),
      y: Math.min(Math.max(event.clientY - rect.top, 0), rect.height),
    }
  }

  const finish = (box: ViewBox) => {
    if (!adapter) return
    const small = box.width < APP_NOTE_MIN_MARK_PX || box.height < APP_NOTE_MIN_MARK_PX
    if (!small) return pointing.startDraft(adapter.targetOf(box, place, shown))
    if (mode !== 'capture' && attachment.viewer !== 'video') return
    pointing.startDraft(
      attachmentWholeTarget(attachment.viewer, place, shown) ??
        adapter.targetOf(whole, place, shown),
    )
  }

  const shownBox = drag ? boxOf(drag.from, drag.to) : null
  return (
    <div
      ref={rootRef}
      data-mark-layer
      className={`absolute inset-0 ${drawing ? 'cursor-crosshair touch-none' : 'pointer-events-none'}`}
      {...(drawing
        ? {
            onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
              if (event.button !== 0) return
              event.currentTarget.setPointerCapture?.(event.pointerId)
              const at = pointOf(event)
              setDrag({ from: at, to: at })
            },
            onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
              if (drag) setDrag({ ...drag, to: pointOf(event) })
            },
            onPointerUp: (event: PointerEvent<HTMLDivElement>) => {
              if (!drag) return
              const box = boxOf(drag.from, pointOf(event))
              setDrag(null)
              finish(box)
            },
          }
        : {})}
    >
      <AppPageNotes
        marks={marks}
        numbers
        linkedNoteId={pointing.linkedNoteId}
        flashNoteId={pointing.flashNoteId}
        onLinkNote={pointing.onLinkNote}
      />
      {activityBox ? (
        <div
          data-agent-box
          aria-hidden
          className="pointer-events-none absolute animate-pulse rounded-md border-2 border-dashed border-(--status-running-bg) bg-(--status-running-soft-bg)/40"
          style={{
            left: activityBox.x,
            top: activityBox.y,
            width: activityBox.width,
            height: activityBox.height,
          }}
        />
      ) : null}
      {shownBox ? (
        <div
          data-drag-box
          aria-hidden
          className="pointer-events-none absolute rounded-sm border-2 border-dashed border-(--accent-primary) bg-(--accent-primary)/10"
          style={{
            left: shownBox.x,
            top: shownBox.y,
            width: shownBox.width,
            height: shownBox.height,
          }}
        />
      ) : null}
      {draft && draftBox ? (
        <>
          <div
            ref={draftRef}
            data-draft-box
            aria-hidden
            className="pointer-events-none absolute rounded-sm border-2 border-dashed border-(--accent-primary) bg-(--accent-primary)/10"
            style={{
              left: draftBox.x,
              top: draftBox.y,
              width: draftBox.width,
              height: draftBox.height,
            }}
          />
          <NoteForAgentPopover
            anchorRef={draftRef}
            title={draft.title}
            where={where}
            onCancel={pointing.cancelDraft}
            onAdd={(comment) => pointing.addNote(comment)}
          />
        </>
      ) : null}
    </div>
  )
}
