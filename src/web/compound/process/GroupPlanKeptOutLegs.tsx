import { GROUP_PLAN_COPY, type GroupPlanAction, type GroupPlanKeptOutRow } from '../../../headless'
import GroupPlanActions from './GroupPlanActions'

export type GroupPlanKeptOutLegsProps = {
  rows: GroupPlanKeptOutRow[]
  /** Sends an action on a story; no buttons when unset. */
  onAction?: (action: GroupPlanAction, legId: string) => void
  /** Opens the run the group follows for a story. */
  onOpenRun?: (runId: string, projectId: string) => void
  /** The action whose question shows open at first, on its story, as a press would open it. */
  initialConfirm?: { action: GroupPlanAction; legId?: string }
}

/**
 * The stories a group run does not plan again, in a section of their own: each
 * with its project, why, and the run the group follows, and — while the plan
 * is decided — Remove, asked first in place, or Replan once that run is over.
 * Listed without buttons under the approved line.
 * Native peer: `native/compound/process/GroupPlanKeptOutLegs`.
 */
export default function GroupPlanKeptOutLegs({
  rows,
  onAction,
  onOpenRun,
  initialConfirm,
}: GroupPlanKeptOutLegsProps) {
  if (rows.length === 0) return null
  return (
    <div className="flex min-w-0 flex-col gap-1.5" data-group-plan-kept-out>
      <span className="text-[11.5px] font-medium text-(--text-muted)">
        {GROUP_PLAN_COPY.keptOut}
      </span>
      {rows.map(({ legId, projectName, title, reason, line, openRun, actions }) => {
        const link =
          openRun && onOpenRun ? (
            <button
              type="button"
              className="text-[11.5px] underline text-(--text-secondary)"
              onClick={() => onOpenRun(openRun.runId, openRun.projectId)}
            >
              {GROUP_PLAN_COPY.openItsRun}
            </button>
          ) : null
        return (
          <div
            key={legId}
            className="flex min-w-0 flex-wrap items-center gap-2 rounded-md px-2.5 py-1.5"
            style={{ border: '1px solid var(--border-subtle)' }}
            data-kept-out-reason={reason}
          >
            <span className="rounded-full bg-(--surface-raised) px-2 py-px text-[11px] font-medium text-(--text-secondary)">
              {projectName}
            </span>
            <span className="text-[12.5px] font-medium text-(--text-primary)">{title}</span>
            <span className="text-[12px] text-(--text-muted)">{line}</span>
            {onAction && actions.length > 0 ? (
              <GroupPlanActions
                actions={actions}
                onAction={(action) => onAction(action, legId)}
                inRow
                {...(link ? { beside: link } : {})}
                {...(initialConfirm?.legId === legId
                  ? { initialConfirm: initialConfirm.action }
                  : {})}
              />
            ) : link ? (
              <span className="ml-auto">{link}</span>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
