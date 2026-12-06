export type AppNoteNumberProps = {
  number: number
  agent?: boolean
  /** On a person's blue bubble: white with the number in blue. */
  inverted?: boolean
  className?: string
}

/** A note's number, as its row, badge and sent message show it; an agent's in the agent's colour. */
export default function AppNoteNumber({
  number,
  agent = false,
  inverted = false,
  className,
}: AppNoteNumberProps) {
  const tone = inverted
    ? 'bg-(--surface-raised) text-(--accent-primary)'
    : agent
      ? 'bg-(--status-running-bg) text-(--status-running-fg)'
      : 'bg-(--accent-primary) text-(--text-on-accent)'
  return (
    <span
      className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[11px] font-semibold tabular-nums ${tone} ${className ?? ''}`}
    >
      {number}
    </span>
  )
}
