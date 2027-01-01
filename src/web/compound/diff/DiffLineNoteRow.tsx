import type { DiffLineNote } from '../../../headless/utils/discardNotesTypes'
import { Button } from '../../primitives/Button'

/** Under the lines of a diff a note is about: the lines that are not in the file, what it is, and its button. */
export function DiffLineNoteRow({
  note,
  onAct,
}: {
  note: DiffLineNote
  onAct?: (id: string) => void
}) {
  return (
    <div className="bg-orange-500/10" data-diff-note={note.id}>
      {note.gone.map((line, i) => (
        <div key={i} className="whitespace-pre py-0.5 pl-24 pr-2 text-(--text-primary)">
          {line || ' '}
        </div>
      ))}
      <div className="sticky left-0 flex w-fit max-w-full flex-wrap items-center gap-2 py-1 pl-24 pr-2 font-sans">
        <span className="text-[11px] font-medium text-orange-700 dark:text-orange-400">
          {note.text}
        </span>
        {onAct ? (
          <Button size="sm" variant="secondary" onClick={() => onAct(note.id)}>
            {note.action}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
