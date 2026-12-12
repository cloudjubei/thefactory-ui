import { GROUP_PLAN_COPY, type GroupPlanRemovedRow } from '../../../headless'

export type GroupPlanRemovedLegsProps = {
  rows: GroupPlanRemovedRow[]
}

/**
 * The stories that left the group while its plan was on hold, each with its
 * project and why — one removed with another names it.
 * Native peer: `native/compound/process/GroupPlanRemovedLegs`.
 */
export default function GroupPlanRemovedLegs({ rows }: GroupPlanRemovedLegsProps) {
  if (rows.length === 0) return null
  return (
    <div className="flex min-w-0 flex-col gap-1.5" data-group-plan-removed>
      <span className="text-[11.5px] font-medium text-(--text-muted)">
        {GROUP_PLAN_COPY.removed}
      </span>
      {rows.map((row) => (
        <div
          key={row.legId}
          className="flex min-w-0 flex-wrap items-center gap-2 rounded-md px-2.5 py-1.5"
          style={{ border: '1px dashed var(--border-subtle)' }}
          data-removed-reason={row.reason}
        >
          <span className="rounded-full bg-(--surface-raised) px-2 py-px text-[11px] font-medium text-(--text-secondary)">
            {row.projectName}
          </span>
          <span className="text-[12.5px] text-(--text-secondary) line-through">{row.title}</span>
          <span className="text-[12px] text-(--text-muted)">{row.line}</span>
        </div>
      ))}
    </div>
  )
}
