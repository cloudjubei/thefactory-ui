import { Fragment } from 'react'
import { GOAL_LOOP_COPY, type GoalLoopGoalView } from '../../../headless'
import GoalLoopCard from './GoalLoopCard'

export type GoalLoopGoalProps = { goal: GoalLoopGoalView }

/** What the loop works towards and what holds it, fixed since its start. */
export default function GoalLoopGoal({ goal }: GoalLoopGoalProps) {
  return (
    <GoalLoopCard title={GOAL_LOOP_COPY.goal.title}>
      <p className="m-0 px-4 pb-2.5 text-(--text-secondary)">{goal.about}</p>
      <dl className="m-0 grid grid-cols-[64px_minmax(0,1fr)] gap-x-3 gap-y-1.5 border-t border-(--border-subtle) px-4 py-2.5">
        {goal.rows.map((row) => (
          <Fragment key={row.label}>
            <dt className="text-(--text-muted)">{row.label}</dt>
            <dd className="m-0 flex flex-col gap-[5px]">
              {row.values.map((value) => (
                <div key={value}>{value}</div>
              ))}
            </dd>
          </Fragment>
        ))}
      </dl>
      <div className="border-t border-(--border-subtle) px-4 pt-2.5 pb-3.5 text-[12px] text-(--text-muted)">
        {goal.fixed}
      </div>
    </GoalLoopCard>
  )
}
