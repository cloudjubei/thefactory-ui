import { GOAL_LOOP_COPY, type GoalLoopDashboard } from '../../../headless'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'

export type GoalLoopNeedsYouProps = {
  needs: NonNullable<GoalLoopDashboard['needs']>
  onReview: () => void
}

/** The sign-off that waits for the person, beside the chart, with why its last approval brought nothing in; Review opens it. */
export default function GoalLoopNeedsYou({ needs, onReview }: GoalLoopNeedsYouProps) {
  const { title, review } = GOAL_LOOP_COPY.needs
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-2 rounded-xl border border-(--status-on_hold-soft-border) bg-[color-mix(in_srgb,var(--status-on_hold-soft-bg)_55%,var(--surface-raised))] px-4 py-3 @max-[521px]:order-first"
    >
      <div className="text-[11px] font-semibold tracking-wider text-(--status-on_hold-soft-fg) uppercase">
        {title}
      </div>
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-col">
          <b className="text-[14px] font-bold">{needs.title}</b>
          <span className="text-(--text-secondary)">{needs.line}</span>
        </div>
        <Button size="sm" className="shrink-0" onClick={onReview}>
          {review}
        </Button>
      </div>
      {needs.notice ? <Alert className="[overflow-wrap:anywhere]">{needs.notice}</Alert> : null}
    </section>
  )
}
