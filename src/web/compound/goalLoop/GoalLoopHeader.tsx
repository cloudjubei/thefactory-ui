import { useEffect, useRef, type ReactNode, type Ref } from 'react'
import {
  GOAL_LOOP_COPY,
  runModelLabel,
  type GoalAgentsLine as GoalAgentsLineView,
  type GoalLoopHeaderView,
} from '../../../headless'
import { IconChat, IconPlay } from '../../icons'
import Alert from '../../primitives/Alert'
import { Button } from '../../primitives/Button'
import HeaderBar from '../HeaderBar'
import RunModelChip from '../chat/signoff/RunModelChip'
import ToneBadge from '../chips/ToneBadge'
import GoalAgentsLine from './GoalAgentsLine'
import GoalLoopTile from './GoalLoopTile'

export type GoalLoopHeaderProps = {
  header: GoalLoopHeaderView
  /** The loop's agents in one line under it, and what opens their list; the agent's own chip does too. */
  agents?: { line: GoalAgentsLineView; open: () => void }
  /** Opens the project's chat; no button without it. */
  onAsk?: () => void
  /** Stop asks first: this only opens the question. */
  onRequestStop: () => void
  onConfirmStop: () => void
  onCancelStop: () => void
  onStartAgain: () => void
  /** Leads to the start of another loop; this one stays as it is. */
  onNewLoop: () => void
  /** Why an action was taken back: here it is seen wherever the page is scrolled to. */
  error?: string | null
  onDismissError?: () => void
}

function HeaderButton({
  ref,
  label,
  onClick,
  children,
}: {
  ref?: Ref<HTMLButtonElement>
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      ref={ref}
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
 * The loop's header: its name and state, since when it runs, what it does now in
 * one line, its agent, and Stop — which asks under the header before anything
 * ends — or, once it is over without its target, Start again and New loop. Under
 * it stand its agents in their order.
 */
export default function GoalLoopHeader({
  header,
  agents,
  onAsk,
  onRequestStop,
  onConfirmStop,
  onCancelStop,
  onStartAgain,
  onNewLoop,
  error = null,
  onDismissError,
}: GoalLoopHeaderProps) {
  const { ask, stop, banner } = GOAL_LOOP_COPY
  const stopRef = useRef<HTMLButtonElement>(null)
  const againRef = useRef<HTMLButtonElement>(null)
  const keepRef = useRef<HTMLButtonElement>(null)
  const asked = header.stopAsk !== undefined
  const wasAsked = useRef(asked)
  useEffect(() => {
    if (asked) keepRef.current?.focus()
    else if (wasAsked.current) (stopRef.current ?? againRef.current)?.focus()
    wasAsked.current = asked
  }, [asked])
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
          {header.now ? (
            <span
              className="font-semibold [overflow-wrap:anywhere] @max-[521px]:basis-full"
              style={{ color: `var(--status-${header.now.tone}-soft-fg)` }}
            >
              <span
                aria-hidden
                className="mr-1.5 inline-block size-[7px] rounded-full"
                style={{
                  background:
                    header.now.tone === 'queued'
                      ? 'var(--border-strong)'
                      : `var(--status-${header.now.tone}-bg)`,
                }}
              />
              {header.now.text}
            </span>
          ) : null}
        </>
      }
      trailing={
        <>
          {agents ? (
            <button
              type="button"
              onClick={agents.open}
              title={GOAL_LOOP_COPY.agents.showHint}
              aria-label={GOAL_LOOP_COPY.agents.show(runModelLabel(header.agent) ?? '')}
              className="rounded-full hover:brightness-95 dark:hover:brightness-125"
            >
              <RunModelChip model={header.agent} isPlain />
            </button>
          ) : (
            <RunModelChip model={header.agent} />
          )}
          {onAsk ? (
            <HeaderButton label={ask} onClick={onAsk}>
              <IconChat className="size-4" />
            </HeaderButton>
          ) : null}
          {header.canStop ? (
            <HeaderButton ref={stopRef} label={stop.button} onClick={onRequestStop}>
              <span aria-hidden className="size-3 rounded-[2px] bg-(--status-stuck-bg)" />
            </HeaderButton>
          ) : null}
          {header.canStartAgain ? (
            <HeaderButton ref={againRef} label={stop.again} onClick={onStartAgain}>
              <IconPlay className="size-4" />
            </HeaderButton>
          ) : null}
          {header.canStartAgain ? (
            <Button variant="secondary" size="sm" onClick={onNewLoop}>
              {banner.newLoop}
            </Button>
          ) : null}
        </>
      }
    >
      {header.stopAsk ? (
        <div
          role="alertdialog"
          aria-label={stop.button}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onCancelStop()
          }}
          className="flex basis-full flex-wrap items-center gap-2 rounded-lg border border-(--status-stuck-soft-border) bg-(--status-stuck-soft-bg) px-3 py-2.5 text-[13px] text-(--status-stuck-soft-fg)"
        >
          <span className="flex-[1_1_260px]">{header.stopAsk}</span>
          <Button variant="danger" size="sm" onClick={onConfirmStop}>
            {stop.confirm}
          </Button>
          <Button ref={keepRef} variant="secondary" size="sm" onClick={onCancelStop}>
            {stop.cancel}
          </Button>
        </div>
      ) : null}
      {error ? (
        <Alert className="basis-full" {...(onDismissError ? { onDismiss: onDismissError } : {})}>
          {error}
        </Alert>
      ) : null}
      {agents ? <GoalAgentsLine line={agents.line} onOpen={agents.open} /> : null}
    </HeaderBar>
  )
}
