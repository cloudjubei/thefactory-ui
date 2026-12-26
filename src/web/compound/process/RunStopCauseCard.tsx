import type { ReactNode } from 'react'
import type { ChatContext, ProcessManagerCauseMove } from 'thefactory-tools/types'

import type { ProcessStopCauseView } from '../../../headless/utils/processStopCauseTypes'
import { Button } from '../../primitives/Button'
import ToneBadge from '../chips/ToneBadge'

export type RunStopCauseCardProps = {
  view: ProcessStopCauseView
  /** Inside the "Needs you" card, which draws the frame. */
  embedded?: boolean
  /** A move is on its way: both buttons wait. */
  busy?: boolean
  /** Why the last move was refused. */
  error?: string | null
  /** Take a move; without it the offer only says what it found. */
  onTake?: (move: ProcessManagerCauseMove) => void
  /** Open a chat: the request's, or the owning project's working it. Without it the rows only say so. */
  onOpenChat?: (context: ChatContext) => void
}

function Row({
  opens,
  onOpenChat,
  children,
}: {
  opens: ChatContext | undefined
  onOpenChat: ((context: ChatContext) => void) | undefined
  children: ReactNode
}) {
  const className =
    'flex min-w-0 items-center gap-2 rounded-md border border-(--border-subtle) bg-(--surface-raised) px-2.5 py-1.5 text-left text-[12.5px]'
  if (!opens || !onOpenChat) return <div className={className}>{children}</div>
  return (
    <button
      type="button"
      className={`${className} cursor-pointer hover:bg-(--surface-hover)`}
      onClick={() => onOpenChat(opens)}
    >
      {children}
    </button>
  )
}

/**
 * A stop whose cause lies in another project: what the run needs from it and
 * the two moves — fix it here, or ask that project — each with what it does;
 * once one is taken, the run waiting on that request, its row and status, and
 * the chat working it; delivered once the request is.
 */
export default function RunStopCauseCard({
  view,
  embedded = false,
  busy = false,
  error,
  onTake,
  onOpenChat,
}: RunStopCauseCardProps) {
  const tone = view.state === 'delivered' ? 'done' : 'on_hold'
  const frame = embedded ? 'mt-2' : 'mx-3 mt-3 rounded-xl px-4 py-3'
  const style = embedded
    ? undefined
    : {
        background: `color-mix(in srgb, var(--status-${tone}-soft-bg) 45%, var(--surface-raised))`,
        border: `1px solid var(--status-${tone}-soft-border)`,
      }
  if (view.state === 'offer') {
    return (
      <section
        aria-label={view.heading}
        className={`flex min-w-0 flex-col gap-2 text-[12.5px] ${frame}`}
        style={style}
      >
        <h3 className="m-0 text-[14px] font-semibold text-(--text-primary)">{view.heading}</h3>
        <p className="m-0 text-(--text-primary)">{view.missing}</p>
        <p className="m-0 break-words font-mono text-[11.5px] text-(--text-muted)">
          {view.evidence}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          {view.moves.map((move, at) => (
            <div key={move.move} className="flex min-w-0 flex-1 flex-col items-start gap-1">
              <Button
                size="sm"
                variant={at === 0 ? 'primary' : 'secondary'}
                disabled={busy || !onTake}
                onClick={() => onTake?.(move.move)}
              >
                {move.label}
              </Button>
              <span className="text-[12px] text-(--text-secondary)">{move.detail}</span>
            </div>
          ))}
        </div>
        <p className="m-0 text-[12px] text-(--text-muted)">{view.footnote}</p>
        {error ? (
          <p role="alert" className="m-0 text-[12px] text-(--status-stuck-soft-fg)">
            {error}
          </p>
        ) : null}
      </section>
    )
  }
  return (
    <section
      role="status"
      aria-label={view.heading}
      className={`flex min-w-0 flex-col gap-2 text-[12.5px] ${frame}`}
      style={style}
    >
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className={`size-2.5 shrink-0 rounded-full ${view.state === 'waiting' ? 'animate-pulse' : ''}`}
          style={{ background: `var(--status-${tone}-soft-fg)` }}
        />
        <h3 className="m-0 text-[14px] font-semibold text-(--text-primary)">{view.heading}</h3>
      </div>
      <Row opens={view.request.opens} onOpenChat={onOpenChat}>
        <span className="min-w-0 flex-1 truncate text-(--text-primary)">{view.request.title}</span>
        {view.request.status ? (
          <ToneBadge tone={view.request.status.tone}>{view.request.status.label}</ToneBadge>
        ) : null}
      </Row>
      {view.chat ? (
        <Row opens={view.chat.opens} onOpenChat={onOpenChat}>
          <span className="min-w-0 flex-1 truncate text-(--text-secondary)">{view.chat.label}</span>
          <span aria-hidden className="text-(--text-muted)">
            ›
          </span>
        </Row>
      ) : null}
      <p className="m-0 text-[12px] text-(--text-secondary)">{view.detail}</p>
    </section>
  )
}
