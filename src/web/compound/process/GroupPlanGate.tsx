import { useMemo } from 'react'

import {
  groupPlanApprovedOf,
  groupPlanDecisions,
  groupPlanDismissal,
  groupPlanDismissible,
  groupPlanLegRows,
  groupPlanOrderView,
  groupPlanRunAsPlanned,
  groupPlanPhase,
  useGroupPlan,
  usePlanDismissed,
  useProjectsOptional,
} from '../../../headless'
import GroupPlanGatePanel from './GroupPlanGatePanel'
import PlanApproved from './PlanApproved'

export type GroupPlanGateProps = {
  groupRunId: string
  /** Read the plan again when this moves on — the group run's update time. */
  revision?: string | number
  /** Opens one story's planning run, where an apply that failed is answered. */
  onOpenRun?: (runId: string, projectId: string) => void
  /** Opens the group run; unset on the group run itself. */
  onOpenGroupRun?: () => void
}

/**
 * A group run planned first, at its one plan gate: every story, in every
 * project, read and decided through the group's plan route, a decision shown
 * at once and taken back when refused. Once approved and released, a compact
 * approved line while the group's implementation runs, until dismissed; once
 * its group run ended without the plan, the plan until dismissed.
 */
export default function GroupPlanGate({
  groupRunId,
  revision,
  onOpenRun,
  onOpenGroupRun,
}: GroupPlanGateProps) {
  const plan = useGroupPlan(groupRunId, revision)
  const projects = useProjectsOptional()?.projects
  const names = useMemo(
    () => Object.fromEntries((projects ?? []).map((p) => [p.id, p.title])),
    [projects],
  )
  const { dismissed, dismiss } = usePlanDismissed(groupPlanDismissal(groupRunId))
  if (!plan.view || dismissed || plan.view.planDismissedAt !== undefined) return null
  if (plan.view.approved) {
    const approved = groupPlanApprovedOf(plan.view)
    if (!approved) return null
    return (
      <PlanApproved view={approved} {...(onOpenGroupRun ? { onOpenRun: onOpenGroupRun } : {})} />
    )
  }
  const phase = groupPlanPhase(plan.view)
  const order = plan.run
    ? groupPlanOrderView(
        groupPlanRunAsPlanned(plan.run, plan.view, plan.chosen),
        names,
        (plan.view.newProjects ?? []).map((p) => p.projectId),
      )
    : undefined
  return (
    <GroupPlanGatePanel
      phase={phase}
      rows={groupPlanLegRows(plan.view, names)}
      {...(order ? { order } : {})}
      onChoose={plan.choose}
      decisions={groupPlanDecisions(phase, plan.deciding)}
      onDecide={(choice, note) => void plan.decide(choice, note)}
      onAnswer={(legId, q, a) => void plan.answer(legId, q, a)}
      {...(onOpenRun ? { onOpenRun: (row) => onOpenRun(row.runId, row.projectId) } : {})}
      {...(onOpenGroupRun ? { onOpenGroupRun } : {})}
      {...(groupPlanDismissible(plan.view) ? { onDismiss: dismiss } : {})}
      error={plan.error}
    />
  )
}
