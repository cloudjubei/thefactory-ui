import { GOAL_LOOP_COPY, type GoalLoopWork } from '../../../headless'
import CostChip from '../chips/CostChip'
import GoalLoopCard from './GoalLoopCard'
import GoalLoopWorkSteps from './GoalLoopWorkSteps'

export type GoalLoopWorkingNowProps = {
  work: GoalLoopWork | undefined
  /** What stands here without any steps to show. */
  quiet: string | undefined
  /** Opens the round's own process; no link without it. */
  onOpenRun?: (runId: string) => void
  className?: string
}

/** What the loop does now: its steps with the one at work open, what the round used, the way to its process, and when it next needs the person. */
export default function GoalLoopWorkingNow({
  work,
  quiet,
  onOpenRun,
  className,
}: GoalLoopWorkingNowProps) {
  const { title, openProcess } = GOAL_LOOP_COPY.now
  const styled = className ? { className } : {}
  if (!work) {
    return (
      <GoalLoopCard title={title} {...styled}>
        <div className="px-4 pt-1 pb-4 text-(--text-secondary)">{quiet}</div>
      </GoalLoopCard>
    )
  }
  const { runId } = work
  return (
    <GoalLoopCard
      title={title}
      {...styled}
      end={
        <span className="flex flex-wrap items-center gap-1.5">
          {work.cost ? <CostChip label={work.cost} /> : null}
          {runId && onOpenRun ? (
            <button
              type="button"
              onClick={() => onOpenRun(runId)}
              className="text-[13px] font-medium text-(--accent-primary) hover:underline"
            >
              {openProcess}
            </button>
          ) : null}
        </span>
      }
    >
      <div className="flex flex-col px-4 pb-2">
        <span>
          <b className="text-[14px] font-bold">{work.title}</b>
          {work.repairs ? (
            <span className="ml-1.5 text-[12px] text-(--text-muted)">{work.repairs}</span>
          ) : null}
        </span>
        {work.tried ? <span className="text-(--text-secondary)">{work.tried}</span> : null}
        {work.by ? <span className="text-[12px] text-(--text-muted)">{work.by}</span> : null}
      </div>
      <GoalLoopWorkSteps rows={work.rows} />
      {work.you ? (
        <div className="flex items-baseline gap-3 border-t border-(--border-subtle) px-4 pt-2.5 pb-3">
          <span className="shrink-0 text-(--text-muted)">{GOAL_LOOP_COPY.work.you.title}</span>
          <b
            className={
              work.mood === 'asks' ? 'font-semibold text-(--status-on_hold-soft-fg)' : 'font-medium'
            }
          >
            {work.you}
          </b>
        </div>
      ) : null}
    </GoalLoopCard>
  )
}
