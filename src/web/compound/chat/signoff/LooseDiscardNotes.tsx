import type { LooseDiscardNote } from '../../../../headless/utils/discardNotesTypes'
import { Button } from '../../../primitives/Button'

/** The places a discard left behind that no shown line stands for, and the decided ones with their undo. */
export function LooseDiscardNotes({
  notes,
  error,
  onAct,
}: {
  notes: readonly LooseDiscardNote[]
  error?: string | undefined
  onAct: (id: string) => void
}) {
  if (notes.length === 0 && !error) return null
  return (
    <div className="flex flex-col gap-1.5">
      {notes.map((note) => (
        <div key={note.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
          <span className="min-w-0 text-(--text-secondary)">{note.text}</span>
          {note.code ? (
            <code className="min-w-0 overflow-x-auto whitespace-pre rounded bg-(--surface-muted) px-1.5 py-0.5 text-(--text-primary)">
              {note.code}
            </code>
          ) : null}
          <Button size="sm" variant="secondary" onClick={() => onAct(note.id)}>
            {note.action}
          </Button>
        </div>
      ))}
      {error ? <div className="text-[12px] text-(--status-stuck-soft-fg)">{error}</div> : null}
    </div>
  )
}
