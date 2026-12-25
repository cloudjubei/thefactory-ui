import type { ReactNode } from 'react'
import { GOAL_LOOP_COPY, type GoalLoopHeaderView } from '../../../headless'
import { IconChat, IconPlay } from '../../icons'
import { Button } from '../../primitives/Button'
import HeaderBar from '../HeaderBar'
import RunModelChip from '../chat/signoff/RunModelChip'
import ToneBadge from '../chips/ToneBadge'
import GoalLoopTile from './GoalLoopTile'

export type GoalLoopHeaderProps = {
  header: GoalLoopHeaderView
  /** Opens the project's chat; no button without it. */
  onAsk?: () => void
  /** Stop asks first: this only opens the question. */
  onRequestStop: () => void
  onConfirmStop: () => void
  onCancelStop: () => void
  onStartAgain: () => void
}

function HeaderButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-(--border-default) bg-(--surface-raised) text-(--text-secondary) hover:bg-(--surface-hover)"
    >
      {children}
    </button>
  )
}

/**
 * The loop's header: its name and state, since when it runs and on which agent,
 * and Stop — which asks under the header before anything ends — or, once it was
 * stopped, Start again.
 */
export default function GoalLoopHeader({
  header,
  onAsk,
  onRequestStop,
  onConfirmStop,
  onCancelStop,
  onStartAgain,
}: GoalLoopHeaderProps) {
  const { ask, stop } = GOAL_LOOP_COPY
  return (
    <HeaderBar
      page
      sticky
      leading={<GoalLoopTile />}
      title={header.name}
      pill={<ToneBadge tone={header.tone.tone}>{header.tone.label}</ToneBadge>}
      meta={
        <>
          <span>{header.kind}</span>
          <span className="text-(--text-muted)">{header.since}</span>
        </>
      }
      trailing={
        <>
          <RunModelChip model={header.agent} />
          {onAsk ? (
            <HeaderButton label={ask} onClick={onAsk}>
              <IconChat className="size-4" />
            </HeaderButton>
          ) : null}
          {header.canStop ? (
            <HeaderButton label={stop.button} onClick={onRequestStop}>
              <span aria-hidden className="size-3 rounded-[2px] bg-(--status-stuck-bg)" />
            </HeaderButton>
          ) : null}
          {header.canStartAgain ? (
            <HeaderButton label={stop.again} onClick={onStartAgain}>
              <IconPlay className="size-4" />
            </HeaderButton>
          ) : null}
        </>
      }
    >
      {header.stopAsk ? (
        <div
          role="alertdialog"
          aria-label={stop.button}
          className="flex basis-full flex-wrap items-center gap-2 rounded-lg border border-(--status-stuck-soft-border) bg-(--status-stuck-soft-bg) px-3 py-2.5 text-[13px] text-(--status-stuck-soft-fg)"
        >
          <span className="flex-[1_1_260px]">{header.stopAsk}</span>
          <Button variant="danger" size="sm" onClick={onConfirmStop}>
            {stop.confirm}
          </Button>
          <Button variant="secondary" size="sm" onClick={onCancelStop}>
            {stop.cancel}
          </Button>
        </div>
      ) : null}
    </HeaderBar>
  )
}
