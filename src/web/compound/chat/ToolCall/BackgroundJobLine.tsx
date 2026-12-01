import { useState } from 'react'
import { Button } from '../../../primitives/Button'
import { Input } from '../../../primitives/Input'
import {
  BACKGROUND_JOB_DEFAULT_CANCEL_REASON,
  BACKGROUND_JOB_DEFAULT_LINE_LAYOUT,
  BACKGROUND_JOB_TEXT,
} from '../../../../headless/utils/backgroundJobRowConstants'
import type {
  BackgroundJobEndedTone,
  BackgroundJobLineLayout,
  BackgroundJobRowView,
} from '../../../../headless/utils/backgroundJobRowTypes'
import { DURATION_CHIP_CLASS } from './StatusIcon'

const FACT_CHIP_CLASS =
  'inline-flex items-center rounded-full bg-neutral-500/10 px-1.5 py-0.5 text-[11px] font-medium text-(--text-secondary) tabular-nums'

const ENDED_TONE_CLASS: Record<BackgroundJobEndedTone, string> = {
  person: 'text-(--text-secondary)',
  guard: 'text-(--status-blocked-soft-fg)',
  error: 'text-(--status-stuck-soft-fg)',
}

export type BackgroundJobLineProps = {
  view: BackgroundJobRowView
  /** Cancel the job with the person's reason. */
  onCancel: (reason: string) => void
  /** Show the job's state chip in the line: off where the row's own chip already says it. */
  showLabel?: boolean
  layout?: BackgroundJobLineLayout
}

/**
 * A tool row's background job: its try, progress and when the guard ends it,
 * with Cancel on the row. Cancel asks in place for a short reason the agent is
 * told; the line then reads "Cancelling…" at once. An ended job says who ended
 * it and why — the person, or the guard.
 */
export default function BackgroundJobLine({
  view,
  onCancel,
  showLabel = false,
  layout = BACKGROUND_JOB_DEFAULT_LINE_LAYOUT,
}: BackgroundJobLineProps) {
  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState(BACKGROUND_JOB_DEFAULT_CANCEL_REASON)
  const confirming = asking && view.canCancel
  const label = showLabel ? view.label : undefined
  const bar = layout === 'bar' && view.progress !== undefined
  const cancelButton =
    view.canCancel && !confirming ? (
      <button
        type="button"
        className="ml-auto shrink-0 text-[11px] font-medium text-(--text-secondary) hover:text-(--status-stuck-soft-fg) hover:underline"
        aria-label={BACKGROUND_JOB_TEXT.cancelLabel}
        onClick={() => setAsking(true)}
      >
        {BACKGROUND_JOB_TEXT.cancel}
      </button>
    ) : null

  return (
    <div
      className="-mt-1 flex flex-col gap-1.5 px-3 pb-2 cursor-auto"
      onClick={(e) => e.stopPropagation()}
    >
      {bar ? (
        <div className="flex items-center gap-2">
          <div
            className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-neutral-500/15"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round((view.progress ?? 0) * 100)}
          >
            <div
              className="h-full rounded-full bg-blue-500"
              style={{ width: `${Math.round((view.progress ?? 0) * 100)}%` }}
            />
          </div>
          {cancelButton}
        </div>
      ) : null}
      {label || view.facts.length > 0 || view.note || (!bar && cancelButton) ? (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {label ? <span className={DURATION_CHIP_CLASS}>{label}</span> : null}
          {bar ? (
            <span className="text-[11px] text-(--text-secondary) tabular-nums">
              {view.facts.join(' · ')}
            </span>
          ) : (
            view.facts.map((fact) => (
              <span key={fact} className={FACT_CHIP_CLASS}>
                {fact}
              </span>
            ))
          )}
          {view.note ? (
            <span className="text-[11px] text-(--text-secondary)">{view.note}</span>
          ) : null}
          {bar ? null : cancelButton}
        </div>
      ) : null}
      {view.ended ? (
        <p
          className={`line-clamp-2 text-xs leading-snug break-words ${ENDED_TONE_CLASS[view.ended.tone]}`}
          title={view.ended.text}
        >
          {view.ended.text}
        </p>
      ) : null}
      {confirming ? (
        <form
          className="flex flex-col gap-1.5 rounded-md border border-(--border-subtle) bg-(--surface-base) p-2"
          onSubmit={(e) => {
            e.preventDefault()
            setAsking(false)
            onCancel(reason)
          }}
        >
          <span className="text-xs font-semibold">{BACKGROUND_JOB_TEXT.confirmAsk}</span>
          <Input
            size="sm"
            aria-label={BACKGROUND_JOB_TEXT.reasonLabel}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            autoFocus
          />
          <span className="text-[11px] text-(--text-secondary)">
            {BACKGROUND_JOB_TEXT.reasonHint}
          </span>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setAsking(false)}>
              {BACKGROUND_JOB_TEXT.keep}
            </Button>
            <Button type="submit" variant="danger" size="sm">
              {BACKGROUND_JOB_TEXT.confirmCancel}
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  )
}
