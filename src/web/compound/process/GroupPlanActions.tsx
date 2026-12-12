import { useState } from 'react'

import type { GroupPlanAction, GroupPlanActionView } from '../../../headless'

export type GroupPlanActionsProps = {
  actions: GroupPlanActionView[]
  onAction: (action: GroupPlanAction) => void
  /** The action whose question shows open at first, as a press would open it. */
  initialConfirm?: GroupPlanAction
}

/**
 * Action buttons at the group's plan gate — on a story (Reject, Replan,
 * Remove) or on the group (Run approved legs). One that asks first opens its
 * question in place, naming the stories it touches, as the gate's Reject asks.
 * Native peer: `native/compound/process/GroupPlanActions`.
 */
export default function GroupPlanActions({
  actions,
  onAction,
  initialConfirm,
}: GroupPlanActionsProps) {
  const [opened, setOpened] = useState<GroupPlanAction | undefined>(initialConfirm)
  const asking = actions.find((a) => a.action === opened && a.confirm)
  if (actions.length === 0) return null
  if (asking?.confirm) {
    const { confirm } = asking
    const go = asking.action === 'run-approved'
    return (
      <div className="flex flex-col gap-1.5 text-[12.5px] text-(--text-primary)" role="group">
        <span>{confirm.question}</span>
        {confirm.lists.map((list) => (
          <div key={list.label} className="flex min-w-0 flex-wrap gap-1.5 text-[12px]">
            <span className="text-(--text-muted)">{list.label}:</span>
            <span className="min-w-0">{list.names.join(', ')}</span>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={`rounded-md px-2.5 py-1 font-medium ${go ? 'text-(--text-on-accent)' : ''}`}
            style={
              go
                ? { background: 'var(--accent-primary)' }
                : {
                    background: 'var(--status-stuck-soft-bg)',
                    border: '1px solid var(--status-stuck-soft-border)',
                    color: 'var(--status-stuck-soft-fg)',
                  }
            }
            onClick={() => {
              setOpened(undefined)
              onAction(asking.action)
            }}
          >
            {confirm.confirm}
          </button>
          <button
            type="button"
            className="px-2 py-1 text-(--text-secondary)"
            onClick={() => setOpened(undefined)}
          >
            {confirm.cancel}
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((a) => (
        <button
          key={a.action}
          type="button"
          disabled={a.disabled}
          aria-busy={a.pending}
          className={`rounded-md px-3 py-1 text-[12.5px] font-medium text-(--text-primary) ${
            a.disabled && !a.pending ? 'opacity-50' : ''
          }`}
          style={{ border: '1px solid var(--border-default)' }}
          onClick={() => (a.confirm ? setOpened(a.action) : onAction(a.action))}
        >
          {a.label}
        </button>
      ))}
    </div>
  )
}
