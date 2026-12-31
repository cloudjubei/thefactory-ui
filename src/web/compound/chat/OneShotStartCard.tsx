import type { ReactNode } from 'react'
import { oneShotStartView } from '../../../headless/utils/oneShotStart'
import type { OneShotProcess } from '../../../headless/utils/oneShotStartTypes'
import ToolAskCard from './ToolAskCard'

export type OneShotStartCardProps = {
  process: OneShotProcess
  /** The model the run works on, as the host's own chip draws and picks it. */
  modelChip: ReactNode
  /** An agent asks for the run, rather than the person starting it. */
  byAgent?: boolean
  /** The agent's own reason. */
  why?: string
  busy: boolean
  error?: string | null
  /** Why the run cannot start as it stands. */
  problem?: string
  /** False while what the start needs is still being read. */
  ready?: boolean
  children?: ReactNode
  onStart: () => void
  onNotNow: () => void
  onLater?: () => void
}

/**
 * The small window a one-shot run starts from: what the process does, the model it runs on,
 * Start and Not now. What the start still needs decided — a story's open work — goes between.
 * Purely presentational. Native peer: `native/compound/chat/OneShotStartCard`.
 */
export default function OneShotStartCard({
  process,
  modelChip,
  byAgent,
  why,
  busy,
  error,
  problem,
  ready,
  children,
  onStart,
  onNotNow,
  onLater,
}: OneShotStartCardProps) {
  return (
    <ToolAskCard
      view={oneShotStartView(process, {
        ...(byAgent ? { byAgent } : {}),
        ...(why ? { why } : {}),
      })}
      busy={busy}
      {...(error !== undefined ? { error } : {})}
      {...(problem !== undefined ? { problem } : {})}
      {...(ready !== undefined ? { ready } : {})}
      onApprove={onStart}
      onDeny={onNotNow}
      {...(onLater ? { onLater } : {})}
    >
      {process.description ? (
        <p className="text-[13px] leading-relaxed text-(--text-secondary)">{process.description}</p>
      ) : null}
      {children}
      <div className="flex flex-wrap items-center gap-2">{modelChip}</div>
    </ToolAskCard>
  )
}
