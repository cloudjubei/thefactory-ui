import { useMemo, useState, useSyncExternalStore } from 'react'
import {
  PlanDismissals,
  groupPlanDecisions,
  groupPlanDismissal,
  groupPlanDismissible,
  groupPlanLegRows,
  groupPlanPhase,
  type GroupPlanView,
} from 'thefactory-ui/headless'
import GroupPlanGatePanel from '../../src/web/compound/process/GroupPlanGatePanel'

const KEEP_MS = 900
const noop = () => {}

/**
 * A group's plan that ended without going ahead, its x wired as the app wires
 * it, against a host that keeps the dismissal (`fails` false) or refuses it:
 * the plan goes at once, and comes back when the host refused.
 */
export function GroupPlanEndedDismissDemo({
  view,
  names,
  fails,
}: {
  view: GroupPlanView
  names: Record<string, string>
  fails: boolean
}) {
  const [round, setRound] = useState(0)
  const [kept, setKept] = useState(false)
  const dismissal = groupPlanDismissal(view.groupRunId)
  const dismissals = useMemo(
    () =>
      new PlanDismissals(
        () =>
          new Promise<void>((resolve, reject) =>
            setTimeout(() => {
              if (fails) reject(new Error('refused'))
              else {
                setKept(true)
                resolve()
              }
            }, KEEP_MS),
          ),
      ),
    [fails, round],
  )
  const isDismissed = () => dismissals.isDismissed(dismissal.key)
  const dismissed = useSyncExternalStore(dismissals.subscribe, isDismissed, isDismissed)
  if (dismissed) {
    return (
      <div className="flex items-center gap-2 text-[12px] text-(--text-tertiary)">
        <span>
          {kept ? 'Closed and kept on the group run.' : 'Closed; keeping it on the group run…'}
        </span>
        <button
          type="button"
          className="underline"
          onClick={() => {
            setKept(false)
            setRound((n) => n + 1)
          }}
        >
          Show again
        </button>
      </div>
    )
  }
  const phase = groupPlanPhase(view)
  return (
    <GroupPlanGatePanel
      phase={phase}
      rows={groupPlanLegRows(view, names)}
      decisions={groupPlanDecisions(phase, undefined)}
      onDecide={noop}
      onOpenRun={noop}
      onOpenGroupRun={noop}
      {...(groupPlanDismissible(view)
        ? { onDismiss: () => void dismissals.dismiss(dismissal) }
        : {})}
    />
  )
}
