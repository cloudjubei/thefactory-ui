import { GOAL_LOOP_COPY, type GoalLoopLiveView } from '../../../headless'
import CostChip from '../chips/CostChip'
import DurationChip from '../chips/DurationChip'
import StatusMarker from '../process/StatusMarker'
import GoalLoopCard from './GoalLoopCard'

export type GoalLoopWorkingNowProps = {
  live: GoalLoopLiveView | undefined
  /** What stands here without a round at work. */
  quiet: string | undefined
  /** Opens the round's own process; no link without it. */
  onOpenRun?: (runId: string) => void
}

/** The round at work: what it tries, the step it is on, its time and cost, and the way to its process. */
export default function GoalLoopWorkingNow({ live, quiet, onOpenRun }: GoalLoopWorkingNowProps) {
  const { title, openProcess } = GOAL_LOOP_COPY.now
  return (
    <GoalLoopCard title={title}>
      {live ? (
        <div className="flex gap-2.5 border-t border-(--border-subtle) px-4 pt-2.5 pb-3">
          <StatusMarker shape="ring" tone="running" spin />
          <div className="flex min-w-0 flex-col items-start gap-[3px]">
            <b className="font-bold">{live.title}</b>
            {live.tried ? <span>{live.tried}</span> : null}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-(--status-running-soft-fg)">{live.step}</span>
              <DurationChip label={live.duration} />
              <CostChip label={live.cost} />
            </div>
            {onOpenRun ? (
              <button
                type="button"
                onClick={() => onOpenRun(live.runId)}
                className="text-[13px] font-medium text-(--accent-primary) hover:underline"
              >
                {openProcess}
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="px-4 pt-1 pb-4 text-(--text-secondary)">{quiet}</div>
      )}
    </GoalLoopCard>
  )
}
