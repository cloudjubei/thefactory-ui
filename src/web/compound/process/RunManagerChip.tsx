import type {
  ProcessManagerBudgetView,
  ProcessManagerRaise,
  ProcessRunManagerView,
} from '../../../headless'
import Tooltip from '../../primitives/Tooltip'
import RunManagerLimits from './RunManagerLimits'

export type RunManagerChipProps = {
  view: ProcessRunManagerView
  budget: ProcessManagerBudgetView
  /** Raise limits from its callout; read-only without it. */
  raise?: ProcessManagerRaise
  /** Why the last raise was refused, shown in its callout whether or not Raise limits is still offered. */
  error?: string
}

/**
 * The run's manager in its head: "Manager · model", its dot the stuck colour
 * once it used a limit up. Hover or focus shows its limits, a click pins them,
 * like the cost chip; Raise limits sits in the callout.
 */
export function RunManagerChip({ view, budget, raise, error }: RunManagerChipProps) {
  return (
    <Tooltip
      content={
        <RunManagerLimits
          view={view}
          budget={budget}
          {...(raise ? { raise } : {})}
          {...(error ? { error } : {})}
        />
      }
      placement="bottom"
      allowedPlacements={['bottom', 'top']}
      sideAlign="end"
      anchorTabIndex={0}
      anchorClassName="inline-flex cursor-pointer rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-(--accent-primary)"
    >
      <span className="inline-flex h-7 items-center gap-1.5 rounded-md border border-(--border-subtle) px-2 text-[11px] text-(--text-secondary)">
        <span
          aria-hidden
          className={`size-2 rounded-full ${
            budget.exhausted ? 'bg-(--status-stuck-bg)' : 'bg-(--status-done-bg)'
          }`}
        />
        {view.label}
      </span>
    </Tooltip>
  )
}
