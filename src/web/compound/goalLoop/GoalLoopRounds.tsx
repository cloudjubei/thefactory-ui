import { Fragment } from 'react'
import { GOAL_LOOP_COPY, type GoalRoundRow, type UseGoalLoop } from '../../../headless'
import SegmentedControl from '../../primitives/SegmentedControl'
import CostChip from '../chips/CostChip'
import DurationChip from '../chips/DurationChip'
import GoalLoopCard from './GoalLoopCard'
import GoalRoundMark from './GoalRoundMark'

export type GoalLoopRoundsProps = {
  rounds: UseGoalLoop['rounds']
  onOpenRound: (n: number) => void
}

const WORDS = GOAL_LOOP_COPY.rounds

function RoundRow({ row, onOpen }: { row: GoalRoundRow; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="grid w-full grid-cols-[22px_minmax(0,1fr)_auto_auto_auto] items-center gap-3 border-t border-(--border-subtle) px-4 py-2 text-left hover:bg-(--surface-muted) @max-[521px]:grid-cols-[22px_minmax(0,1fr)_auto] @max-[521px]:gap-x-2.5 @max-[521px]:gap-y-1"
    >
      <GoalRoundMark result={row.result} />
      <span className="flex min-w-0 flex-col">
        <b className="truncate font-semibold @max-[521px]:whitespace-normal">{row.tried}</b>
        <span className="text-[12px] text-(--text-secondary)">{row.line}</span>
      </span>
      <span className="text-[12px] text-(--text-muted) tabular-nums @max-[521px]:hidden">
        {row.when}
      </span>
      <span className="flex min-w-14 [&>span]:grow [&>span]:justify-center @max-[521px]:hidden">
        <DurationChip label={row.duration} />
      </span>
      <CostChip label={row.cost} />
    </button>
  )
}

/** Every round that ended and the one that stands still, newest first, with the person's last look between the rows it parts. */
export default function GoalLoopRounds({ rounds, onOpenRound }: GoalLoopRoundsProps) {
  return (
    <GoalLoopCard
      title={WORDS.title}
      meta={rounds.meta}
      end={
        <SegmentedControl
          size="sm"
          ariaLabel={WORDS.title}
          options={[
            { value: 'all', label: WORDS.all },
            { value: 'kept', label: WORDS.kept },
          ]}
          value={rounds.only}
          onChange={(only) => rounds.setOnly(only === 'kept' ? 'kept' : 'all')}
        />
      }
    >
      {rounds.empty ? (
        <div className="px-4 pt-1 pb-4 text-(--text-secondary)">{rounds.empty}</div>
      ) : null}
      <div>
        {rounds.rows.map((row) => (
          <Fragment key={row.n}>
            {row.lookAbove && rounds.lookLine ? (
              <div className="border-t border-(--accent-primary) px-4 py-[3px] text-[11.5px] font-semibold text-(--accent-soft-fg)">
                {rounds.lookLine}
              </div>
            ) : null}
            <RoundRow row={row} onOpen={() => onOpenRound(row.n)} />
          </Fragment>
        ))}
      </div>
      {rounds.more ? (
        <button
          type="button"
          onClick={rounds.toggleAll}
          className="block px-4 py-2.5 text-[13px] font-medium text-(--accent-primary) hover:underline"
        >
          {rounds.more}
        </button>
      ) : null}
    </GoalLoopCard>
  )
}
