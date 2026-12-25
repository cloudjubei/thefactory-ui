import { GOAL_LOOP_COPY } from '../../../headless'

export type GoalLookFirstProps = {
  title: string
  /** `round`: the round a line came from, where several are listed together. */
  lines: readonly { text: string; round?: number }[]
}

/** What a person reads before anything else of a change, or that nothing in it is unusual. */
export default function GoalLookFirst({ title, lines }: GoalLookFirstProps) {
  if (lines.length === 0) {
    return (
      <div className="rounded-lg border border-l-[3px] border-(--border-subtle) border-l-(--border-strong) px-3 py-[9px] font-medium text-(--text-secondary)">
        {title}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-[3px] rounded-lg border border-l-[3px] border-(--border-subtle) border-l-(--status-on_hold-bg) bg-[color-mix(in_srgb,var(--status-on_hold-bg)_8%,var(--surface-raised))] px-3 py-[9px]">
      <b className="font-bold">{title}</b>
      {lines.map(({ text, round }) => (
        <span key={`${round}-${text}`} className="[overflow-wrap:anywhere]">
          {text}
          {round !== undefined ? (
            <span className="text-(--text-muted)">
              {' '}
              {GOAL_LOOP_COPY.roundName(round).toLowerCase()}
            </span>
          ) : null}
        </span>
      ))}
    </div>
  )
}
