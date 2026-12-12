import type { ReactNode } from 'react'

import {
  PROCESS_MANAGER_TAB_COPY,
  type ProcessManagerBudgetView,
  type ProcessRunManagerView,
} from '../../../headless'
import type { UseRunFullAuto } from '../../../headless/hooks/useRunFullAuto'
import { FULL_AUTO_COPY } from '../../../headless/utils/fullAutoCardConstants'
import { formatDateTime } from '../../../headless/utils/time'
import { Button } from '../../primitives/Button'
import FullAutoCard from '../supervisor/FullAutoCard'
import RunManagerBar from './RunManagerBar'
import { RunManagerChip } from './RunManagerChip'

export type ManagerTabProps = {
  view: ProcessRunManagerView
  budget: ProcessManagerBudgetView
  /** What the run stopped on, while its manager has the stop. */
  headline?: string
  /** The run's chat, embedded: where the manager works. */
  chat?: ReactNode
  /** Open the run's chat where the app opens it, when it cannot be embedded here. */
  onOpenChat?: () => void
  /** On a full-auto run: what full auto answered and handed over, with Undo. */
  fullAuto?: UseRunFullAuto
}

/**
 * A run's Manager tab, read live off the run: the manager its launch froze,
 * what it is doing on the stop, what it used of each limit and what its turns
 * cost so far, on a full-auto run what full auto answered with Undo, and its
 * conversation in the run's chat.
 */
export default function ManagerTab({
  view,
  budget,
  headline,
  chat,
  onOpenChat,
  fullAuto,
}: ManagerTabProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-3 pb-3">
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <RunManagerChip view={view} />
        <span className="text-[12px] text-(--text-muted)">{view.detail}</span>
      </div>
      {view.status ? (
        <RunManagerBar status={view.status} {...(headline ? { headline } : {})} />
      ) : null}
      <section aria-label={PROCESS_MANAGER_TAB_COPY.limits} className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
            {PROCESS_MANAGER_TAB_COPY.limits}
          </span>
          <span className="text-[12px] text-(--text-secondary)">
            {PROCESS_MANAGER_TAB_COPY.cost} {budget.cost}
          </span>
        </div>
        {budget.spent ? (
          <div
            role="alert"
            className="rounded-md px-2.5 py-2 text-[12px]"
            style={{
              background: 'var(--status-on_hold-soft-bg)',
              border: '1px solid var(--status-on_hold-soft-border)',
              color: 'var(--status-on_hold-soft-fg)',
            }}
          >
            {budget.spent}
          </div>
        ) : null}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {budget.rows.map((row) => (
            <div key={row.key} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between text-[12px]">
                <span className="text-(--text-secondary)">{row.label}</span>
                <span
                  className={row.spent ? 'text-(--status-on_hold-soft-fg)' : 'text-(--text-muted)'}
                >
                  {row.used} / {row.limit}
                </span>
              </div>
              <div
                role="meter"
                aria-label={row.label}
                aria-valuemin={0}
                aria-valuemax={1}
                aria-valuenow={row.fraction}
                className="h-1.5 overflow-hidden rounded-full bg-(--surface-muted)"
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.round(row.fraction * 100)}%`,
                    background: row.spent ? 'var(--status-on_hold-bg)' : 'var(--status-done-bg)',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
      {fullAuto ? (
        <section aria-label={FULL_AUTO_COPY.heading} className="flex flex-col gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
            {FULL_AUTO_COPY.heading}
          </span>
          {fullAuto.error ? (
            <div role="alert" className="text-[12px] text-(--status-stuck-fg)">
              {fullAuto.error}
            </div>
          ) : null}
          {fullAuto.cards.length === 0 ? (
            <span className="text-[12px] text-(--text-muted)">{FULL_AUTO_COPY.none}</span>
          ) : (
            fullAuto.cards.map((card) => (
              <FullAutoCard
                key={card.id}
                card={card}
                at={formatDateTime(new Date(card.at))}
                onUndo={fullAuto.undo}
              />
            ))
          )}
        </section>
      ) : null}
      <section
        aria-label={PROCESS_MANAGER_TAB_COPY.conversation}
        className="flex min-h-[360px] flex-1 flex-col gap-2"
      >
        <span className="text-[10px] font-semibold uppercase tracking-wider text-(--text-muted)">
          {PROCESS_MANAGER_TAB_COPY.conversation}
        </span>
        {chat ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-(--border-subtle)">
            {chat}
          </div>
        ) : onOpenChat ? (
          <Button size="sm" variant="secondary" className="w-fit" onClick={onOpenChat}>
            {PROCESS_MANAGER_TAB_COPY.openChat}
          </Button>
        ) : (
          <span className="text-[12px] text-(--text-muted)">{PROCESS_MANAGER_TAB_COPY.noChat}</span>
        )}
      </section>
    </div>
  )
}
