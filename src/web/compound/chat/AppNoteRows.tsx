import { useLayoutEffect, useRef, useState } from 'react'
import { useAppNotePictures } from '../../../headless/hooks/useAppNotePictures'
import { appNoteGroups } from '../../../headless/utils/appNoteGroups'
import { appNoteRows, appNotesSummary } from '../../../headless/utils/appNotes'
import { APP_NOTE_TEXT } from '../../../headless/utils/appNotesConstants'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import { scrollMoreBelow } from '../../../headless/utils/scrollEdge'
import { IconChevronDown, IconClose, IconEye } from '../../icons'
import AppNoteNumber from './AppNoteNumber'
import AppNotePicture from './AppNotePicture'
import { AppNoteGroupIcon } from './SentAppNotes'

export type AppNoteRowsProps = {
  notes: readonly AppNote[]
  /** Absent, the rows are read-only: no note editing, no Remove. */
  onChangeNotes?: (notes: AppNote[]) => void
  /** Each row shows a picture of what it points at. */
  pictures?: boolean
  /** A viewable URL for a note's screenshot. */
  getPictureUrl?: (path: string) => Promise<string | null>
  /** A row's Show on page. Absent, the row has none. */
  onShowNote?: (id: string) => void
  linkedNoteId?: string | null
  onLinkNote?: (id: string | null) => void
}

const ICON_BUTTON =
  'inline-flex size-7 items-center justify-center rounded-md border border-(--border-default) bg-(--surface-raised) text-(--text-secondary) hover:bg-(--surface-hover) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)'

const WITH_PICTURE =
  "grid-cols-[auto_auto_minmax(0,1fr)_auto] [grid-template-areas:'num_pic_head_act'_'num_pic_note_act'] @max-[420px]:[grid-template-areas:'num_pic_head_act'_'note_note_note_note']"
const WITHOUT_PICTURE =
  "grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:'num_head_act'_'num_note_act'] @max-[420px]:[grid-template-areas:'num_head_act'_'note_note_note']"

/**
 * The notes waiting in the composer, grouped by the file or page they are on (each note keeping
 * the number it was made with, so a group may read 1, 4), as rows: each its number, a picture of what
 * it points at, what it is and where it was made, a note box that grows, Show on page and Remove.
 * In a narrow list the note box takes a line of its own under the rest. The row under the pointer
 * and its badge on the page show linked. A chevron folds the list to one line. A list taller than
 * its room scrolls inside, its foot faded and More below under it while more notes sit below.
 */
export default function AppNoteRows({
  notes,
  onChangeNotes,
  pictures = true,
  getPictureUrl,
  onShowNote,
  linkedNoteId,
  onLinkNote,
}: AppNoteRowsProps) {
  const [collapsed, setCollapsed] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const [moreBelow, setMoreBelow] = useState(false)
  const rows = appNoteRows(notes)
  const groups = appNoteGroups(notes)
  const urls = useAppNotePictures(
    pictures ? rows.flatMap((row) => (row.screenshotFile ? [row.screenshotFile] : [])) : [],
    getPictureUrl,
  )
  useLayoutEffect(() => {
    setMoreBelow(listRef.current ? scrollMoreBelow(listRef.current) : false)
  }, [notes, collapsed])
  if (!rows.length) return null
  const toggleLabel = collapsed ? APP_NOTE_TEXT.expand : APP_NOTE_TEXT.collapse
  return (
    <section aria-label={APP_NOTE_TEXT.notesOnMessage} className="flex flex-col gap-1.5 px-2 pt-2">
      <div className="flex items-center gap-2 px-0.5">
        <span className="shrink-0 text-[12px] font-semibold text-(--text-secondary)">
          {APP_NOTE_TEXT.forAgent(APP_NOTE_TEXT.count(rows.length))}
        </span>
        <span className="min-w-0 flex-1 truncate text-[12px] text-(--text-muted)">
          {collapsed ? appNotesSummary(rows) : ''}
        </span>
        <button
          type="button"
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
          className="inline-flex size-6 items-center justify-center rounded-md text-(--text-secondary) hover:bg-(--surface-hover) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)"
        >
          <IconChevronDown
            className={`size-4 transition-transform ${collapsed ? '' : 'rotate-180'}`}
          />
        </button>
      </div>
      {collapsed ? null : (
        <div className="flex min-h-0 flex-col">
          <div className="relative flex min-h-0 flex-col">
            <div
              ref={listRef}
              data-testid="app-note-rows-list"
              onScroll={(event) => setMoreBelow(scrollMoreBelow(event.currentTarget))}
              className="@container flex max-h-[300px] flex-col gap-1.5 overflow-y-auto [scrollbar-gutter:stable] [scrollbar-width:thin]"
            >
              {groups.map((group) => (
                <div
                  key={group.key}
                  role="group"
                  aria-label={APP_NOTE_TEXT.group(group.name, group.count)}
                  className="flex flex-col gap-1.5"
                >
                  <div className="flex min-w-0 items-center gap-1.5 px-0.5 text-[12px]">
                    <span className="flex shrink-0">
                      <AppNoteGroupIcon group={group} />
                    </span>
                    <span
                      title={group.name}
                      className="min-w-0 truncate font-semibold text-(--text-primary)"
                    >
                      {group.name}
                    </span>
                    <span className="shrink-0 text-(--text-muted)">· {group.count}</span>
                  </div>
                  <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                    {group.rows.map((row) => {
                      const linked = linkedNoteId === row.id
                      return (
                        <li
                          key={row.id}
                          data-linked={linked}
                          onMouseEnter={() => onLinkNote?.(row.id)}
                          onMouseLeave={() => onLinkNote?.(null)}
                          className={`grid items-start gap-x-2.5 gap-y-1.5 rounded-[10px] border bg-(--surface-raised) p-2 ${
                            pictures ? WITH_PICTURE : WITHOUT_PICTURE
                          } ${
                            linked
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
                          {pictures ? (
                            <span className="[grid-area:pic]">
                              <AppNotePicture
                                row={row}
                                {...(row.screenshotFile && urls[row.screenshotFile]
                                  ? { url: urls[row.screenshotFile] }
                                  : {})}
                              />
                            </span>
                          ) : null}
                          <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 [grid-area:head]">
                            <strong className="max-w-full truncate text-[13px] font-semibold text-(--text-primary)">
                              {row.label}
                            </strong>
                            <span className="max-w-full truncate text-[11px] text-(--text-muted)">
                              {row.where}
                            </span>
                          </div>
                          <textarea
                            aria-label={APP_NOTE_TEXT.noteFor(row.number)}
                            placeholder={APP_NOTE_TEXT.notePlaceholder}
                            rows={2}
                            value={row.comment}
                            readOnly={!onChangeNotes}
                            onChange={(event) =>
                              onChangeNotes?.(
                                notes.map((note) =>
                                  note.id === row.id
                                    ? { ...note, comment: event.target.value }
                                    : note,
                                ),
                              )
                            }
                            className="field-sizing-content min-h-[44px] w-full resize-none rounded-md border border-(--border-subtle) bg-(--surface-base) px-2 py-1 text-[13px] text-(--text-primary) [grid-area:note] placeholder:text-(--text-muted) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)"
                          />
                          {(onShowNote && row.showable) || onChangeNotes ? (
                            <div className="flex flex-col gap-1 [grid-area:act] @max-[420px]:flex-row">
                              {onShowNote && row.showable ? (
                                <button
                                  type="button"
                                  aria-label={APP_NOTE_TEXT.showOnPage}
                                  title={APP_NOTE_TEXT.showOnPage}
                                  onClick={() => onShowNote(row.id)}
                                  className={ICON_BUTTON}
                                >
                                  <IconEye className="size-3.5" />
                                </button>
                              ) : null}
                              {onChangeNotes ? (
                                <button
                                  type="button"
                                  aria-label={APP_NOTE_TEXT.remove(row.number)}
                                  title={APP_NOTE_TEXT.remove(row.number)}
                                  onClick={() =>
                                    onChangeNotes(notes.filter((note) => note.id !== row.id))
                                  }
                                  className={ICON_BUTTON}
                                >
                                  <IconClose className="size-3.5" />
                                </button>
                              ) : null}
                            </div>
                          ) : null}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
            {moreBelow ? (
              <div
                data-testid="app-note-rows-fade"
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-linear-to-t from-(--surface-base) to-transparent"
              />
            ) : null}
          </div>
          {moreBelow ? (
            <div data-testid="app-note-rows-more" className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() =>
                  listRef.current?.scrollTo({
                    top: listRef.current.scrollHeight,
                    behavior: 'smooth',
                  })
                }
                className="inline-flex items-center gap-1 rounded-full border border-(--border-default) bg-(--surface-raised) px-2.5 py-0.5 text-[12px] text-(--text-secondary) shadow-(--shadow-1) hover:bg-(--surface-hover) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)"
              >
                {APP_NOTE_TEXT.moreBelow}
                <IconChevronDown className="size-3.5" />
              </button>
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}
