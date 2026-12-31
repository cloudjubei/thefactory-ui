import type { ReactNode } from 'react'
import {
  GOAL_LOOP_BUDGET_PLACEHOLDER,
  GOAL_LOOP_COPY,
  type LaunchModelChipSlot,
  type UseGoalLoop,
} from '../../../headless'
import { Button } from '../../primitives/Button'
import { Input } from '../../primitives/Input'
import GoalAgentsList from './GoalAgentsList'
import GoalLoopCard from './GoalLoopCard'
import GoalLoopTile from './GoalLoopTile'

export type GoalLoopStartCardProps = {
  start: UseGoalLoop['start']
  /** The app's launch chooser: it picks for one agent of the list alone. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
}

const WORDS = GOAL_LOOP_COPY.start
const AGENTS = GOAL_LOOP_COPY.agents
const LABEL_CLASS = 'mb-1.5 block text-[12px] text-(--text-secondary)'

function StartForm({ start, renderModelChip }: GoalLoopStartCardProps) {
  const { rule } = start.agents
  return (
    <form
      className="flex flex-col gap-4 px-4 pt-1 pb-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (start.canStart) void start.go()
      }}
    >
      <div>
        <span className={LABEL_CLASS}>{WORDS.goal}</span>
        {start.goals.map((goal) => (
          <button
            key={goal.id}
            type="button"
            aria-pressed={goal.chosen}
            disabled={start.busy}
            onClick={() => start.choose(goal.id)}
            className={`mb-1.5 flex w-full flex-col rounded-lg border px-3 py-[9px] text-left ${
              goal.chosen
                ? 'border-(--accent-primary) bg-(--accent-soft-bg)'
                : 'border-(--border-default) hover:bg-(--surface-hover)'
            }`}
          >
            <b className="font-bold">{goal.name}</b>
            <span className="text-[12px] text-(--text-secondary)">{goal.line}</span>
          </button>
        ))}
      </div>
      <div inert={start.busy}>
        <span className={LABEL_CLASS}>
          {rule ? AGENTS.titled(AGENTS.title, rule) : WORDS.agent}
        </span>
        <GoalAgentsList
          inForm
          list={start.agents}
          {...(renderModelChip ? { renderModelChip } : {})}
        />
      </div>
      <label>
        <span className={LABEL_CLASS}>{WORDS.budget}</span>
        <span className="flex items-center gap-1.5">
          $
          <Input
            className="w-[110px]"
            inputMode="decimal"
            required
            aria-label={WORDS.budget}
            value={start.budget}
            placeholder={GOAL_LOOP_BUDGET_PLACEHOLDER}
            disabled={start.busy}
            onChange={(e) => start.setBudget(e.target.value)}
          />
          {start.budgetHint ? (
            <span className="text-[12px] text-(--status-stuck-soft-fg)">{start.budgetHint}</span>
          ) : null}
        </span>
      </label>
      <div>
        <Button type="submit" size="sm" disabled={!start.canStart}>
          {start.busy ? WORDS.starting : WORDS.button}
        </Button>
      </div>
    </form>
  )
}

/**
 * The page of a project without a loop: what a loop is, and its start — one of
 * the approved goals, its agents in their order, and the budget, without which it does not start.
 * Opened by “New loop”, it leads back to the loop before it.
 */
export default function GoalLoopStartCard({ start, renderModelChip }: GoalLoopStartCardProps) {
  return (
    <div className="mx-auto flex w-full max-w-[520px] flex-col items-center gap-2.5 text-center">
      {start.back ? (
        <button
          type="button"
          disabled={start.busy}
          onClick={start.back}
          className="self-start font-medium text-(--accent-primary) hover:underline disabled:opacity-60"
        >
          {WORDS.back}
        </button>
      ) : null}
      <GoalLoopTile size="lg" />
      <h1 className="m-0 text-[20px] font-semibold text-(--text-primary)!">
        {start.back ? GOAL_LOOP_COPY.banner.newLoop : WORDS.none}
      </h1>
      <p className="m-0 max-w-[44ch] text-(--text-secondary)">{WORDS.about}</p>
      <GoalLoopCard title={WORDS.title} className="mt-3 w-full text-left">
        {start.goals.length > 0 ? (
          <StartForm start={start} {...(renderModelChip ? { renderModelChip } : {})} />
        ) : (
          <p className="m-0 px-4 pt-1 pb-4 text-(--text-secondary)">{WORDS.noGoal}</p>
        )}
      </GoalLoopCard>
    </div>
  )
}
