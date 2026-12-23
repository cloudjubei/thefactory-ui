import { useState } from 'react'
import type { ProcessManagerLimits } from 'thefactory-tools/types'

import {
  PROCESS_MANAGER_LIMITS_COPY,
  processManagerRaiseDraft,
  processManagerRaiseRows,
  processManagerRaisedLimits,
  stepProcessManagerLimit,
  type ProcessManagerBudgetView,
  type ProcessManagerRaise,
  type ProcessRunManagerView,
} from '../../../headless'
import { Button } from '../../primitives/Button'

export type RunManagerLimitsProps = {
  view: ProcessRunManagerView
  budget: ProcessManagerBudgetView
  /** Raise limits from here; read-only without it. */
  raise?: ProcessManagerRaise
  /** Why the last raise was refused, shown whether or not Raise limits is still offered. */
  error?: string
  /** Open on the Raise limits form. */
  initialRaising?: boolean
  /** The form's values as it opens, over the limits now. */
  initialDraft?: Partial<ProcessManagerLimits>
}

const stepperButton =
  'flex size-6 items-center justify-center rounded text-[13px] text-(--text-secondary) hover:bg-(--surface-muted) disabled:opacity-40 disabled:hover:bg-transparent'

/**
 * The Manager chip's callout: why the manager handed its stops over, a bar per
 * limit with the used-up one first, what its turns cost so far, and Raise
 * limits, which turns the limits into steppers with Apply to this run. Native
 * peer: `native/compound/process/RunManagerLimits`.
 */
export default function RunManagerLimits({
  view,
  budget,
  raise,
  error,
  initialRaising = false,
  initialDraft,
}: RunManagerLimitsProps) {
  const [raising, setRaising] = useState(initialRaising)
  const [draft, setDraft] = useState<ProcessManagerLimits>(() => ({
    ...processManagerRaiseDraft(budget),
    ...initialDraft,
  }))
  const [alsoForNewRuns, setAlsoForNewRuns] = useState(false)
  const open = () => {
    setDraft(processManagerRaiseDraft(budget))
    setAlsoForNewRuns(false)
    setRaising(true)
  }
  const changed = processManagerRaisedLimits(budget, draft)
  const apply = () => {
    if (!raise) return
    setRaising(false)
    void raise.apply(changed, alsoForNewRuns)
  }

  if (raising && raise) {
    return (
      <div
        role="group"
        aria-label={PROCESS_MANAGER_LIMITS_COPY.raiseTitle}
        className="flex w-[300px] max-w-full flex-col gap-2.5 text-xs text-(--text-primary)"
      >
        <div className="font-semibold">{PROCESS_MANAGER_LIMITS_COPY.raiseTitle}</div>
        <div className="grid grid-cols-[72px_auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-1.5">
          {processManagerRaiseRows(budget, draft).map((row) => (
            <div key={row.key} className="contents">
              <span className="text-(--text-secondary)">{row.label}</span>
              <span className="inline-flex items-center rounded-md border border-(--border-subtle)">
                <button
                  type="button"
                  aria-label={PROCESS_MANAGER_LIMITS_COPY.lower(row.label)}
                  disabled={!row.canLower}
                  className={stepperButton}
                  onClick={() => setDraft(stepProcessManagerLimit(budget, draft, row.key, -1))}
                >
                  −
                </button>
                <span className="min-w-[44px] text-center tabular-nums">{row.value}</span>
                <button
                  type="button"
                  aria-label={PROCESS_MANAGER_LIMITS_COPY.higher(row.label)}
                  className={stepperButton}
                  onClick={() => setDraft(stepProcessManagerLimit(budget, draft, row.key, 1))}
                >
                  +
                </button>
              </span>
              <span className="text-[11px] text-(--text-muted)">{row.hint}</span>
            </div>
          ))}
        </div>
        {raise.alsoFor ? (
          <label className="flex items-center gap-2 text-(--text-secondary)">
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-(--accent-primary)"
              checked={alsoForNewRuns}
              onChange={(e) => setAlsoForNewRuns(e.target.checked)}
            />
            {raise.alsoFor}
          </label>
        ) : null}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="primary"
            disabled={Object.keys(changed).length === 0 || raise.applying}
            onClick={apply}
          >
            {PROCESS_MANAGER_LIMITS_COPY.apply}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setRaising(false)}>
            {PROCESS_MANAGER_LIMITS_COPY.cancel}
          </Button>
        </div>
        <div className="text-[11px] text-(--text-muted)">{PROCESS_MANAGER_LIMITS_COPY.note}</div>
      </div>
    )
  }

  return (
    <div
      role="group"
      aria-label={PROCESS_MANAGER_LIMITS_COPY.callout}
      className="flex w-[300px] max-w-full flex-col gap-2.5 text-xs text-(--text-primary)"
    >
      <div className="font-semibold">{view.title}</div>
      {budget.handedOver ? (
        <div className="text-(--status-stuck-soft-fg)">{budget.handedOver}</div>
      ) : null}
      <div className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1.5">
        {budget.rows.map((row) => (
          <div key={row.key} className="contents">
            <span className="text-(--text-secondary)">{row.label}</span>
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
                  background: row.spent ? 'var(--status-stuck-bg)' : 'var(--status-done-bg)',
                }}
              />
            </div>
            <span
              className={`text-right tabular-nums ${
                row.spent ? 'text-(--status-stuck-soft-fg)' : 'text-(--text-secondary)'
              }`}
            >
              {row.used} / {row.limit}
            </span>
          </div>
        ))}
      </div>
      {(error ?? raise?.error) ? (
        <div role="alert" className="text-(--status-stuck-soft-fg)">
          {error ?? raise?.error}
        </div>
      ) : null}
      <div className="flex items-center gap-2 border-t border-(--border-subtle) pt-2">
        <span className="text-(--text-muted)">
          {PROCESS_MANAGER_LIMITS_COPY.cost} {budget.cost}
        </span>
        {raise ? (
          <button
            type="button"
            onClick={open}
            className="ml-auto font-medium text-(--accent-primary) hover:underline"
          >
            {PROCESS_MANAGER_LIMITS_COPY.raise}
          </button>
        ) : null}
      </div>
    </div>
  )
}
