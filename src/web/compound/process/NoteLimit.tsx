import type { ParkNoteLimit } from '../../../headless'

/**
 * How a note stands against the shared note cap, beside its Send: quiet until
 * it nears the cap, then a count, red with why once past it — Send is held
 * back then, and the note is never cut short.
 */
export default function NoteLimit({
  limit,
  className = '',
}: {
  limit: ParkNoteLimit
  className?: string
}) {
  if (!limit.counter) return null
  return (
    <span
      aria-live="polite"
      className={`text-[11px] tabular-nums ${
        limit.over ? 'font-semibold text-(--status-stuck-soft-fg)' : 'text-(--text-muted)'
      } ${className}`}
    >
      {limit.over && limit.tooLong ? `${limit.counter} · ${limit.tooLong}` : limit.counter}
    </span>
  )
}
