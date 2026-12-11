import { useAppNotePictures } from '../../../headless/hooks/useAppNotePictures'
import { appNoteGroups } from '../../../headless/utils/appNoteGroups'
import type { AppNoteGroup } from '../../../headless/utils/appNoteGroupsTypes'
import { APP_NOTE_TEXT } from '../../../headless/utils/appNotesConstants'
import type { AppNote, AppNoteRow } from '../../../headless/utils/appNotesTypes'
import { IconChevronRight, IconGlobe, IconMonitor } from '../../icons'
import { FileTypeIcon } from '../files/FileTypeIcon'
import AppNoteNumber from './AppNoteNumber'
import AppNotePicture from './AppNotePicture'

export type SentAppNotesProps = {
  notes: readonly AppNote[]
  getPictureUrl?: (path: string) => Promise<string | null>
  align?: 'start' | 'end'
  /** Opens a note: its file beside the chat at its place, or its picture. Left out, rows only read. */
  onOpenNote?: (noteId: string) => void
  /** The note open beside the chat: its row is marked. */
  openNoteId?: string
}

/** A group's icon: the file's type, or the app, a website or Overseer. */
export function AppNoteGroupIcon({ group }: { group: AppNoteGroup }) {
  if (group.file) return <FileTypeIcon name={group.name} size={14} />
  if (group.icon === 'website') return <IconGlobe className="size-3.5 text-(--text-secondary)" />
  return <IconMonitor className="size-3.5 text-(--text-secondary)" />
}

function RowBody({ row, url }: { row: AppNoteRow; url: string | undefined }) {
  return (
    <>
      <span aria-label={row.agent ? APP_NOTE_TEXT.agentNote(row.number) : undefined}>
        <AppNoteNumber number={row.number} agent={row.agent} />
      </span>
      <AppNotePicture row={row} size="small" {...(url ? { url } : {})} />
      <span className="min-w-0 flex-1 break-words text-left text-(--text-primary)">
        <strong className="font-semibold">{row.label}</strong>
        {row.comment ? (
          <span className="text-(--text-secondary)">{` — ${row.comment}`}</span>
        ) : null}
      </span>
    </>
  )
}

/**
 * A message's notes under it, grouped by the file or page they are on (groups in the order first
 * pointed at), each note keeping the number it was made with, so a group may read 1, 4: its number,
 * picture, what it points at and its note. With `onOpenNote` each row opens its note, the open one
 * marked. An agent's notes carry the agent's colour.
 */
export default function SentAppNotes({
  notes,
  getPictureUrl,
  align = 'end',
  onOpenNote,
  openNoteId,
}: SentAppNotesProps) {
  const groups = appNoteGroups(notes)
  const rows = groups.flatMap((group) => group.rows)
  const urls = useAppNotePictures(
    rows.flatMap((row) => (row.screenshotFile ? [row.screenshotFile] : [])),
    getPictureUrl,
  )
  return (
    <div
      aria-label={APP_NOTE_TEXT.notesOnMessage}
      className={`mt-1.5 flex max-w-[85%] flex-col gap-1 ${align === 'end' ? 'self-end' : 'self-start'}`}
    >
      {groups.map((group) => (
        <div
          key={group.key}
          role="group"
          aria-label={APP_NOTE_TEXT.group(group.name, group.count)}
          className="flex flex-col gap-1"
        >
          <div className="flex min-w-0 items-center gap-1.5 pt-1 text-[12px]">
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
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {group.rows.map((row) => {
              const url = row.screenshotFile ? urls[row.screenshotFile] : undefined
              const open = row.id === openNoteId
              const look = `flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-[13px] ${
                open
                  ? 'border-(--accent-primary) bg-(--accent-soft-bg)'
                  : 'border-(--border-subtle) bg-(--surface-raised)'
              }`
              return (
                <li key={row.id}>
                  {onOpenNote ? (
                    <button
                      type="button"
                      aria-label={
                        row.agent
                          ? APP_NOTE_TEXT.openAgentNote(row.number)
                          : APP_NOTE_TEXT.openNote(row.number)
                      }
                      aria-current={open ? 'true' : undefined}
                      onClick={() => onOpenNote(row.id)}
                      className={`${look} hover:border-(--border-strong) focus:outline-none focus:ring-2 focus:ring-(--focus-ring)`}
                    >
                      <RowBody row={row} url={url} />
                      <IconChevronRight className="size-3.5 shrink-0 text-(--text-muted)" />
                    </button>
                  ) : (
                    <div className={look}>
                      <RowBody row={row} url={url} />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
