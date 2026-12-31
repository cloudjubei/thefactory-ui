import type { ReactNode } from 'react'
import {
  GOAL_LOOP_COPY,
  type GoalAgentsFoot,
  type LaunchModelChipSlot,
  type UseGoalLoop,
} from '../../../headless'
import { IconCheck } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import GoalAgentsList from './GoalAgentsList'
import GoalLoopPanelFrame from './GoalLoopPanelFrame'

export type GoalAgentsPanelViewProps = {
  agents: NonNullable<UseGoalLoop['agents']>
  /** The app's launch chooser, which picks for one agent of the list alone. */
  renderModelChip?: (slot: LaunchModelChipSlot) => ReactNode
}

const COPY = GOAL_LOOP_COPY.agents

const FOOT_CLASS: Record<GoalAgentsFoot['state'], string> = {
  saved: 'border-(--border-subtle)',
  unsaved: 'border-(--accent-soft-border) bg-(--accent-soft-bg)',
  refused: 'border-(--status-stuck-soft-border) bg-(--status-stuck-soft-bg)',
}

const LEAD_CLASS: Record<GoalAgentsFoot['state'], string> = {
  saved: 'text-(--status-done-soft-fg)',
  unsaved: 'text-(--text-primary)',
  refused: 'text-(--status-stuck-soft-fg)',
}

function Foot({
  foot,
  onSave,
  onUndo,
}: {
  foot: GoalAgentsFoot
  onSave: () => void
  onUndo: () => void
}) {
  const { state, lead, text, canSave } = foot
  return (
    <div
      role="status"
      className={`flex shrink-0 flex-wrap items-center gap-x-3.5 gap-y-2 border-t px-4 pt-2.5 pb-3 text-[12.5px] text-(--text-secondary) ${FOOT_CLASS[state]}`}
    >
      <span className="flex-[1_1_200px]">
        <b className={`font-semibold ${LEAD_CLASS[state]}`}>
          {state === 'saved' ? (
            <IconCheck className="mr-1 inline size-[13px] align-[-2px]" />
          ) : null}
          {lead}
        </b>{' '}
        {text}
      </span>
      {canSave === undefined ? null : (
        <span className="flex gap-2">
          <Button size="sm" disabled={!canSave} onClick={onSave}>
            {COPY.foot.save}
          </Button>
          <Button variant="secondary" size="sm" onClick={onUndo}>
            {COPY.foot.undo}
          </Button>
        </span>
      )}
    </div>
  )
}

/** The loop's agents over the page: their order and all that can be changed of them, saved once. */
export default function GoalAgentsPanelView({ agents, renderModelChip }: GoalAgentsPanelViewProps) {
  const { list, foot, notice } = agents
  return (
    <GoalLoopPanelFrame title={COPY.title} onClose={agents.close}>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {notice ? <Alert className="m-3">{notice}</Alert> : null}
        {list.rule ? <p className="m-0 px-4 py-3 text-(--text-secondary)">{list.rule}</p> : null}
        <GoalAgentsList list={list} {...(renderModelChip ? { renderModelChip } : {})} />
      </div>
      {foot ? <Foot foot={foot} onSave={() => void agents.save()} onUndo={agents.undo} /> : null}
    </GoalLoopPanelFrame>
  )
}
