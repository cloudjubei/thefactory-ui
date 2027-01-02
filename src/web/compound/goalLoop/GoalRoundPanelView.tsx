import type { ReactNode } from 'react'
import { GOAL_LOOP_COPY, type GoalRoundPanel, type UseGoalLoop } from '../../../headless'
import { IconChevronLeft, IconChevronRight } from '../../icons'
import CostChip from '../chips/CostChip'
import DurationChip from '../chips/DurationChip'
import ToneBadge from '../chips/ToneBadge'
import GoalLoopPanelFrame from './GoalLoopPanelFrame'
import GoalRoundProof from './GoalRoundProof'

export type GoalRoundPanelViewProps = {
  round: GoalRoundPanel
} & Pick<UseGoalLoop, 'openRound' | 'closePanel' | 'diffOf' | 'readDiff'>

const WORDS = GOAL_LOOP_COPY.round

const DOT: Record<GoalRoundPanel['steps'][number]['state'], string> = {
  done: 'bg-(--status-done-bg)',
  bad: 'bg-(--status-stuck-bg)',
  now: 'bg-(--status-running-bg)',
  paused: 'bg-(--text-secondary)',
  off: 'border-[1.5px] border-(--border-strong)',
}

function StepTo({
  label,
  to,
  onOpen,
  children,
}: {
  label: string
  to: number | undefined
  onOpen: (n: number) => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={to === undefined}
      onClick={() => {
        if (to !== undefined) onOpen(to)
      }}
      className="inline-flex size-8 items-center justify-center rounded-md text-(--text-secondary) hover:bg-(--surface-hover) disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  )
}

/** One round that ended or stands still, over the page: how it stands and why, the steps it took, and what it shows for itself. */
export default function GoalRoundPanelView({
  round,
  openRound,
  closePanel,
  diffOf,
  readDiff,
}: GoalRoundPanelViewProps) {
  const { repairs } = round
  return (
    <GoalLoopPanelFrame
      title={round.title}
      pill={<ToneBadge tone={round.tone}>{round.resultLabel}</ToneBadge>}
      onClose={closePanel}
      actions={
        <span className="flex items-center">
          <StepTo label={WORDS.earlier} to={round.earlier} onOpen={openRound}>
            <IconChevronLeft className="size-4" />
          </StepTo>
          <StepTo label={WORDS.later} to={round.later} onOpen={openRound}>
            <IconChevronRight className="size-4" />
          </StepTo>
        </span>
      }
    >
      <div
        key={round.n}
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 *:shrink-0"
      >
        <span className="text-(--text-muted)">
          {round.meta}
          {repairs ? (
            <>
              {` · ${repairs.lead} `}
              <button
                type="button"
                onClick={() => openRound(repairs.n)}
                className="font-medium text-(--accent-primary) hover:underline"
              >
                {repairs.name}
              </button>
            </>
          ) : null}
        </span>
        <h3 className="m-0 text-[17px] leading-[1.35] font-semibold text-(--text-primary)!">
          {round.tried}
        </h3>
        <dl className="m-0 divide-y divide-(--border-subtle) rounded-lg border border-(--border-subtle)">
          {[
            [round.measure, round.number],
            [WORDS.why, round.why],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 px-3 py-2">
              <dt className="text-(--text-secondary)">{label}</dt>
              <dd className="m-0 min-w-0 text-right font-bold [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {round.steps.map((step) => (
            <li
              key={step.name}
              className={`flex items-center gap-2 ${step.state === 'off' ? 'text-(--text-muted)' : ''}`}
            >
              <span aria-hidden className={`size-[9px] shrink-0 rounded-full ${DOT[step.state]}`} />
              {step.label}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-1.5">
          <DurationChip label={round.duration} />
          <CostChip label={round.cost} />
        </div>
        <GoalRoundProof round={round} diffOf={diffOf} readDiff={readDiff} />
        <p className="m-0 text-[12px] text-(--text-muted)">{round.note}</p>
      </div>
    </GoalLoopPanelFrame>
  )
}
