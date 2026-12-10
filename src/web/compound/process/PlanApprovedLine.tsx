import { PLAN_APPROVED_COPY, type PlanApprovedView } from '../../../headless'
import { IconCheckCircle, IconClose } from '../../icons'

export type PlanApprovedLineProps = {
  view: PlanApprovedView
  /** Opens the implementation run; no link when unset — the page already is that run. */
  onOpenRun?: () => void
  /** Dismiss it; no Dismiss without it — a line that is the way to its run stays. */
  onDismiss?: () => void
}

/**
 * A plan approved while its implementation runs: one compact line, who
 * approved it and when, a link to the implementation run, and Dismiss.
 * Native peer: `native/compound/process/PlanApprovedLine`.
 */
export default function PlanApprovedLine({ view, onOpenRun, onDismiss }: PlanApprovedLineProps) {
  return (
    <div
      className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 rounded-md px-2.5 py-1.5"
      style={{
        background: 'var(--status-done-soft-bg)',
        border: '1px solid var(--status-done-soft-border)',
      }}
      data-plan-approved={view.key}
    >
      <IconCheckCircle className="h-3.5 w-3.5 shrink-0 text-(--status-done-soft-fg)" />
      <span className="text-[12.5px] font-medium text-(--status-done-soft-fg)">{view.line}</span>
      {view.meta ? (
        <span className="text-[11.5px] text-(--text-secondary)">{view.meta}</span>
      ) : null}
      <span className="grow" />
      {onOpenRun ? (
        <button
          type="button"
          className="text-[11.5px] underline text-(--text-secondary)"
          onClick={onOpenRun}
        >
          {view.openLabel ?? PLAN_APPROVED_COPY.openRun}
        </button>
      ) : null}
      {onDismiss ? (
        <button
          type="button"
          aria-label={PLAN_APPROVED_COPY.dismiss}
          title={PLAN_APPROVED_COPY.dismiss}
          className="rounded p-0.5 text-(--text-muted) hover:bg-(--surface-hover) hover:text-(--text-primary)"
          onClick={onDismiss}
        >
          <IconClose className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  )
}
