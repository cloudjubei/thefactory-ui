import { useRef, type TouchEvent } from 'react'
import { useAppNotePictures } from '../../../../headless/hooks/useAppNotePictures'
import type { UseNotesPanel } from '../../../../headless/hooks/useNotesPanel'
import { APP_NOTE_TEXT } from '../../../../headless/utils/appNotesConstants'
import type { AppNote, AppNoteRow } from '../../../../headless/utils/appNotesTypes'
import { attachmentEdgeSwipeOpens, notesSwipeHides } from '../../../../headless/utils/notesPanel'
import { NOTES_PANEL_TEXT } from '../../../../headless/utils/notesPanelConstants'
import type { NotesPanelSection, NotesPanelView } from '../../../../headless/utils/notesPanelTypes'
import { IconChevronLeft, IconClose, IconEye, IconPin } from '../../../icons'
import { Button } from '../../../primitives/Button'
import AppNoteNumber from '../AppNoteNumber'
import AppNotePicture from '../AppNotePicture'

export type AttachmentNotesPanelProps = {
  view: NotesPanelView
  panel: Pick<UseNotesPanel, 'reveal' | 'hide' | 'leave' | 'togglePin' | 'select'>
  /** Where this one is drawn: over the file (the edge tab, or slid over), or beside it once pinned. */
  slot: 'over' | 'side'
  /** The composer's notes, every file's: the person's rows edit and remove them through it. */
  notes: readonly AppNote[]
  /** Left out, every row reads only. */
  onChangeNotes?: ((notes: AppNote[]) => void) | undefined
  /** Goes to a note's place on the file and flashes it. */
  onShowNote?: (id: string) => void
  getPictureUrl?: (path: string) => Promise<string | null>
  linkedNoteId?: string | null
  onLinkNote?: (id: string | null) => void
  /** A phone: a swipe in from the edge shows the notes; a tap on the file or a swipe back hides them. */
  phone?: boolean
}

type TouchStart = { x: number; y: number; left: number; width: number }

const firstTouch = (event: TouchEvent, which: 'touches' | 'changedTouches') => {
  const touch = event[which][0]
  return touch ? { x: touch.clientX, y: touch.clientY } : null
}

/** A swipe's travel, and where it began across the area holding the notes. */
function useSwipe(onEnd: (dx: number, dy: number, startX: number, width: number) => void) {
  const start = useRef<TouchStart | null>(null)
  return {
    onTouchStart: (event: TouchEvent<HTMLElement>) => {
      const at = firstTouch(event, 'touches')
      const room = event.currentTarget.parentElement?.getBoundingClientRect()
      start.current = at ? { ...at, left: room?.left ?? 0, width: room?.width ?? 0 } : null
    },
    onTouchEnd: (event: TouchEvent<HTMLElement>) => {
      const from = start.current
      const to = firstTouch(event, 'changedTouches')
      start.current = null
      if (from && to) onEnd(to.x - from.x, to.y - from.y, from.x - from.left, from.width)
    },
  }
}

const ICON_BUTTON =
  'inline-flex size-7 items-center justify-center rounded-md border border-(--border-default) bg-(--surface-raised) text-(--text-secondary) hover:bg-(--surface-hover) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)'

function Row({
  row,
  section,
  props,
  url,
}: {
  row: AppNoteRow
  section: NotesPanelSection
  props: AttachmentNotesPanelProps
  url: string | undefined
}) {
  const { notes, onChangeNotes, onShowNote, panel, view, linkedNoteId, onLinkNote } = props
  const editable = section.editable && !!onChangeNotes
  const selected = view.selectedNoteId === row.id
  const linked = linkedNoteId === row.id
  return (
    <li
      data-selected={selected}
      data-linked={linked}
      onMouseEnter={() => onLinkNote?.(row.id)}
      onMouseLeave={() => onLinkNote?.(null)}
      className={`grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-start gap-x-2.5 gap-y-1 rounded-[10px] border bg-(--surface-raised) p-2 [grid-template-areas:'num_pic_head_act'_'num_pic_note_act'] ${
        section.faded ? 'opacity-60' : ''
      } ${
        selected || linked
          ? 'border-(--accent-primary) ring-1 ring-(--accent-primary)'
          : 'border-(--border-subtle)'
      }`}
    >
      <span
        className="mt-0.5 [grid-area:num]"
        aria-label={row.agent ? APP_NOTE_TEXT.agentNote(row.number) : undefined}
      >
        <AppNoteNumber number={row.number} agent={row.agent} />
      </span>
      <span className="[grid-area:pic]">
        <AppNotePicture row={row} {...(url ? { url } : {})} />
      </span>
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 [grid-area:head]">
        <strong className="max-w-full truncate text-[13px] font-semibold text-(--text-primary)">
          {row.label}
        </strong>
        <span className="max-w-full truncate text-[11px] text-(--text-muted)">{row.where}</span>
      </div>
      {editable ? (
        <textarea
          aria-label={APP_NOTE_TEXT.noteFor(row.number)}
          placeholder={APP_NOTE_TEXT.notePlaceholder}
          rows={2}
          value={row.comment}
          onChange={(event) =>
            onChangeNotes?.(
              notes.map((note) =>
                note.id === row.id ? { ...note, comment: event.target.value } : note,
              ),
            )
          }
          className="field-sizing-content min-h-[44px] w-full resize-none rounded-md border border-(--border-subtle) bg-(--surface-base) px-2 py-1 text-[13px] text-(--text-primary) [grid-area:note] placeholder:text-(--text-muted) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)"
        />
      ) : (
        <p className="m-0 whitespace-pre-wrap break-words text-[13px] text-(--text-primary) [grid-area:note]">
          {row.comment}
        </p>
      )}
      <div className="flex flex-col gap-1 [grid-area:act]">
        {onShowNote && row.showable ? (
          <button
            type="button"
            aria-label={NOTES_PANEL_TEXT.showIt}
            title={NOTES_PANEL_TEXT.showIt}
            onClick={() => {
              panel.select(row.id)
              onShowNote(row.id)
            }}
            className={ICON_BUTTON}
          >
            <IconEye className="size-3.5" />
          </button>
        ) : null}
        {editable ? (
          <button
            type="button"
            aria-label={APP_NOTE_TEXT.remove(row.number)}
            title={APP_NOTE_TEXT.remove(row.number)}
            onClick={() => onChangeNotes?.(notes.filter((note) => note.id !== row.id))}
            className={ICON_BUTTON}
          >
            <IconClose className="size-3.5" />
          </button>
        ) : null}
      </div>
    </li>
  )
}

function Panel(props: AttachmentNotesPanelProps & { over: boolean }) {
  const { view, panel, getPictureUrl, over, phone = false } = props
  const swipe = useSwipe((dx, dy) => {
    if (notesSwipeHides(dx, dy)) panel.hide()
  })
  const rows = view.sections.flatMap((section) => section.rows)
  const urls = useAppNotePictures(
    rows.flatMap((row) => (row.screenshotFile ? [row.screenshotFile] : [])),
    getPictureUrl,
  )
  return (
    <aside
      aria-label={view.title}
      onMouseLeave={over && !phone ? panel.leave : undefined}
      {...(phone ? swipe : {})}
      className={`flex w-[330px] max-w-full shrink-0 flex-col border-l border-(--border-subtle) bg-(--surface-base) ${
        over ? 'absolute inset-y-0 right-0 z-30 shadow-(--shadow-3)' : 'relative'
      }`}
    >
      <div className="flex items-center gap-2 border-b border-(--border-subtle) px-3 py-2">
        <span className="flex min-w-0 flex-1 flex-col">
          {view.caption ? (
            <span className="truncate text-[10px] font-semibold uppercase tracking-[.04em] text-(--text-secondary)">
              {view.caption}
            </span>
          ) : null}
          <b className="truncate text-[13px] text-(--text-primary)">
            {view.title} · {view.count}
          </b>
        </span>
        {view.pin.shown ? (
          <Button
            variant="secondary"
            size="icon"
            pressed={view.pin.pressed}
            aria-label={view.pin.label}
            title={view.pin.label}
            onClick={panel.togglePin}
          >
            <IconPin className="size-4" />
          </Button>
        ) : null}
        <Button
          variant="secondary"
          size="icon"
          aria-label={view.hideLabel}
          title={view.hideLabel}
          onClick={panel.hide}
        >
          <IconClose className="size-4" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pb-2.5">
        {view.sections.map((section) =>
          section.rows.length ? (
            <section key={section.id} aria-label={section.title}>
              <div className="flex items-center gap-1.5 px-3 pb-1.5 pt-3 text-[12px] font-semibold text-(--text-secondary)">
                {section.agent ? (
                  <span aria-hidden className="size-2 rounded-full bg-(--status-running-bg)" />
                ) : null}
                <span>{section.title}</span>
              </div>
              <ul className="m-0 flex list-none flex-col gap-1.5 px-2.5 py-0">
                {(
                  section.entries ?? section.rows.map((row) => ({ kind: 'note' as const, row }))
                ).map((entry) =>
                  entry.kind === 'page' ? (
                    <li
                      key={entry.key}
                      className="flex items-center gap-1.5 px-0.5 pt-1 text-[11px] text-(--text-secondary)"
                    >
                      <span className="font-semibold tabular-nums">{entry.time}</span>
                      <span className="truncate text-(--text-primary)">{entry.name}</span>
                      {entry.address !== entry.name ? (
                        <span className="truncate text-(--text-muted)">· {entry.address}</span>
                      ) : null}
                      <span aria-hidden className="h-px min-w-4 flex-1 bg-(--border-subtle)" />
                    </li>
                  ) : (
                    <Row
                      key={entry.row.id}
                      row={entry.row}
                      section={section}
                      props={props}
                      url={entry.row.screenshotFile ? urls[entry.row.screenshotFile] : undefined}
                    />
                  ),
                )}
              </ul>
            </section>
          ) : null,
        )}
        {view.empty ? (
          <div className="m-3 rounded-lg border border-dashed border-(--border-default) p-3.5 text-[13px] text-(--text-muted)">
            {view.empty}
          </div>
        ) : null}
      </div>
      {view.more ? (
        <div className="border-t border-(--border-subtle) px-3 py-2 text-[12px] text-(--text-secondary)">
          {view.more}
        </div>
      ) : null}
    </aside>
  )
}

/**
 * The one notes panel of a file's viewer. Hidden, it waits behind an edge tab reading "Notes · N"
 * on the right: a click, or the pointer near the edge, slides it over the file, and leaving it
 * slides it away. Pin keeps it in its own space beside the file. It lists the person's notes
 * (editable, removable) and the agent's (its colour, read only), each with Show it. A viewer draws
 * it twice, `over` inside the file's area and `side` beside it; each draws only what belongs there.
 */
export default function AttachmentNotesPanel(props: AttachmentNotesPanelProps) {
  const { view, panel, slot, phone = false } = props
  const edgeSwipe = useSwipe((dx, _dy, startX, width) => {
    if (attachmentEdgeSwipeOpens(startX, dx, width)) panel.reveal()
  })
  if (slot === 'side') return view.shown === 'pinned' ? <Panel {...props} over={false} /> : null
  if (view.shown === 'revealed')
    return (
      <>
        {phone ? (
          <button
            type="button"
            data-notes-scrim
            aria-label={view.hideLabel}
            onClick={panel.hide}
            className="absolute inset-0 z-30 cursor-default bg-black/30"
          />
        ) : null}
        <Panel {...props} over />
      </>
    )
  if (!view.tab.shown) return null
  return (
    <>
      <div
        data-notes-edge
        aria-hidden
        onMouseEnter={phone ? undefined : panel.reveal}
        {...(phone ? edgeSwipe : {})}
        className={`absolute inset-y-0 right-0 z-20 ${phone ? 'w-7' : 'w-3'}`}
      />
      <button
        type="button"
        aria-label={view.tab.ariaLabel}
        title={view.tab.ariaLabel}
        onClick={panel.reveal}
        className="absolute right-0 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-l-lg border border-r-0 border-(--border-default) bg-(--surface-raised) px-1 py-2 text-[11px] font-semibold text-(--text-secondary) shadow-(--shadow-2) hover:text-(--text-primary) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)"
      >
        <IconChevronLeft className="size-3.5" />
        <span className="[writing-mode:vertical-rl] rotate-180">{view.tab.label}</span>
        <AppNoteNumber number={view.count} />
      </button>
    </>
  )
}
