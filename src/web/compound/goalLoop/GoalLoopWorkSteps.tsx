import type { ReactNode } from 'react'
import { GOAL_LOOP_COPY, type GoalWorkRow, type GoalWorkRowState } from '../../../headless'
import { IconCheck, IconPause } from '../../icons'
import Spinner from '../../primitives/Spinner'
import DurationChip from '../chips/DurationChip'
import StatusMarker, { type StatusMarkerProps } from '../process/StatusMarker'
import GoalLoopMeter from './GoalLoopMeter'

export type GoalLoopWorkStepsProps = { rows: readonly GoalWorkRow[] }

const PAUSE = <IconPause className="size-2.5 fill-current stroke-none" />

const MARK: Record<GoalWorkRowState, Omit<StatusMarkerProps, 'size' | 'title'>> = {
  done: {
    shape: 'solid',
    tone: 'done',
    children: <IconCheck className="size-2.5 [stroke-width:3.4]" />,
  },
  now: { shape: 'ring', tone: 'running', spin: true },
  next: { shape: 'dashed', tone: 'queued' },
  void: { shape: 'dashed', tone: 'stuck', tinted: true },
  wait: { shape: 'solid', tone: 'queued', children: PAUSE },
  hold: { shape: 'solid', tone: 'on_hold', children: PAUSE },
}

const NAME_CLASS: Record<GoalWorkRowState, string> = {
  done: 'font-medium',
  now: 'font-semibold',
  next: 'font-medium text-(--text-muted)',
  void: 'font-medium',
  wait: 'font-semibold',
  hold: 'font-semibold text-(--status-on_hold-soft-fg)',
}

function Took({ row }: { row: GoalWorkRow }): ReactNode {
  if (!row.time) return null
  if (row.state === 'now') return <DurationChip label={row.time} />
  return (
    <span
      className={`shrink-0 text-[12px] tabular-nums ${row.state === 'next' ? 'text-(--text-muted)' : 'text-(--text-secondary)'}`}
    >
      {row.time}
    </span>
  )
}

function Step({ row }: { row: GoalWorkRow }) {
  const { state, name, pill, detail, bar, usual, says, doing } = row
  return (
    <li className="relative flex gap-2.5 px-4 py-1.5 not-last:after:absolute not-last:after:top-7 not-last:after:-bottom-[5px] not-last:after:left-[25px] not-last:after:border-l-[1.5px] not-last:after:border-(--border-subtle) not-last:after:content-['']">
      <StatusMarker {...MARK[state]} size="step" title={row.stateLabel} />
      <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <div className="flex min-h-5 items-center gap-2">
          <b className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${NAME_CLASS[state]}`}>{name}</b>
          <Took row={row} />
        </div>
        {pill ? (
          <span className="self-start rounded-full bg-(--surface-muted) px-2 py-px text-[11px] font-semibold text-(--text-secondary)">
            {pill}
          </span>
        ) : null}
        {detail ? (
          <span className="[overflow-wrap:anywhere] text-(--text-secondary)">{detail}</span>
        ) : null}
        {usual ? (
          <div className="flex flex-col gap-1 text-[12px] text-(--text-muted)">
            {bar === undefined ? null : (
              <GoalLoopMeter label={usual} share={bar} tone="running" className="mt-[3px]" />
            )}
            <span>{usual}</span>
          </div>
        ) : null}
        {says ? (
          <div className="flex flex-col gap-[3px] pt-0.5">
            <span className="text-[12px] text-(--text-muted)">
              {GOAL_LOOP_COPY.work.agent.says}
            </span>
            <q
              className="line-clamp-3 min-h-[3lh] [overflow-wrap:anywhere] [quotes:none]"
              title={says}
            >
              {says}
            </q>
          </div>
        ) : null}
        {doing ? (
          <span
            className="flex items-center gap-[7px] text-[12px] text-(--text-secondary)"
            {...(doing.on ? { title: doing.on } : {})}
          >
            <Spinner size={10} color="var(--status-running-bg)" className="shrink-0" />
            <span className="min-w-0 truncate">{doing.text}</span>
          </span>
        ) : null}
      </div>
    </li>
  )
}

/**
 * What the loop does, step by step, drawn like a process run's steps: the one at
 * work is open. What its agent says and does keeps the same room whatever its
 * length, so the page below stands still; a hover shows all of it.
 */
export default function GoalLoopWorkSteps({ rows }: GoalLoopWorkStepsProps) {
  return (
    <ol className="m-0 list-none border-t border-(--border-subtle) p-0 py-1">
      {rows.map((row) => (
        <Step key={row.name} row={row} />
      ))}
    </ol>
  )
}
