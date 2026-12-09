import { useAppNotePictures } from '../../../headless/hooks/useAppNotePictures'
import { appNoteRows } from '../../../headless/utils/appNotes'
import { APP_NOTE_TEXT } from '../../../headless/utils/appNotesConstants'
import type { AppNote } from '../../../headless/utils/appNotesTypes'
import { sentNoteWhere } from '../../../headless/utils/chatRecordingView'
import AppNoteNumber from './AppNoteNumber'
import AppNotePicture from './AppNotePicture'

export type SentAppNotesProps = {
  notes: readonly AppNote[]
  getPictureUrl?: (path: string) => Promise<string | null>
  align?: 'start' | 'end'
}

/**
 * A message's notes under it, as the composer held them: each its number, picture, what it points
 * at, where on Overseer a note of Overseer itself was made, and its note. An agent's notes carry
 * the agent's colour.
 */
export default function SentAppNotes({ notes, getPictureUrl, align = 'end' }: SentAppNotesProps) {
  const rows = appNoteRows(notes)
  const urls = useAppNotePictures(
    rows.flatMap((row) => (row.screenshotFile ? [row.screenshotFile] : [])),
    getPictureUrl,
  )
  return (
    <ul
      aria-label={APP_NOTE_TEXT.notesOnMessage}
      className={`mt-1.5 flex max-w-[85%] flex-col gap-1 ${align === 'end' ? 'self-end' : 'self-start'}`}
    >
      {rows.map((row, index) => {
        const where = notes[index] ? sentNoteWhere(notes[index]) : ''
        return (
          <li
            key={row.id}
            className="flex items-center gap-2 rounded-lg border border-(--border-subtle) bg-(--surface-raised) px-2 py-1.5 text-[13px]"
          >
            <span aria-label={row.agent ? APP_NOTE_TEXT.agentNote(row.number) : undefined}>
              <AppNoteNumber number={row.number} agent={row.agent} />
            </span>
            <AppNotePicture
              row={row}
              size="small"
              {...(row.screenshotFile && urls[row.screenshotFile]
                ? { url: urls[row.screenshotFile] }
                : {})}
            />
            <span className="min-w-0 break-words text-(--text-primary)">
              <strong className="font-semibold">{row.label}</strong>
              {where ? (
                <span className="text-[11px] text-(--text-muted)">{` ${where}`}</span>
              ) : null}
              {row.comment ? (
                <span className="text-(--text-secondary)">{` — ${row.comment}`}</span>
              ) : null}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
