import { useMemo } from 'react'
import { View } from 'react-native'

import {
  groupPlanAnyAtGate,
  groupPlanApprovedOf,
  groupPlanDecisions,
  groupPlanDismissal,
  groupPlanDismissible,
  groupPlanKeptOutRows,
  groupPlanLegRows,
  groupPlanOrderView,
  groupPlanRunAsPlanned,
  groupPlanPhase,
  groupPlanRemovedRows,
  groupPlanRunApproved,
  useGroupPlan,
  usePlanDismissed,
  useProjectsOptional,
  groupPlanStopKey,
  groupPlanStops,
} from '../../../headless'
import GroupPlanGatePanel from './GroupPlanGatePanel'
import GroupPlanKeptOutLegs from './GroupPlanKeptOutLegs'
import GroupPlanRemovedLegs from './GroupPlanRemovedLegs'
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
 * project, read and decided through the group's plan route — each story
 * rejected or removed on its own, a rejection putting the group on hold until
 * it is replanned, removed or the approved legs run, the stories it does not
 * plan again listed apart, a removed one brought back — every decision and
 * action shown at once and taken back when refused. Once approved and released, a compact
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
  const removed = groupPlanRemovedRows(plan.view, names, plan.acting)
  const keptOut = groupPlanKeptOutRows(plan.view, names, plan.acting)
  if (plan.view.approved) {
    const approved = groupPlanApprovedOf(plan.view)
    if (!approved) return null
    const line = (
      <PlanApproved view={approved} {...(onOpenGroupRun ? { onOpenRun: onOpenGroupRun } : {})} />
    )
    if (removed.length + keptOut.length === 0) return line
    return (
      <View style={{ gap: 12 }}>
        {line}
        <GroupPlanKeptOutLegs rows={keptOut} {...(onOpenRun ? { onOpenRun } : {})} />
        <GroupPlanRemovedLegs rows={removed} />
      </View>
    )
  }
  const phase = groupPlanPhase(plan.view)
  const stops = groupPlanStops(plan.view)
  const runApproved = groupPlanRunApproved(plan.view, plan.acting)
  const order = plan.run
    ? groupPlanOrderView(
        groupPlanRunAsPlanned(plan.run, plan.view, plan.chosen),
        names,
        (plan.view.newProjects ?? []).map((p) => p.projectId),
      )
    : undefined
  return (
    <GroupPlanGatePanel
      stop={groupPlanStopKey(plan.view)}
      phase={phase}
      rows={groupPlanLegRows(plan.view, names, plan.acting)}
      {...(order ? { order } : {})}
      onChoose={plan.choose}
      decisions={groupPlanDecisions(
        phase,
        plan.deciding ?? plan.acting?.action,
        groupPlanAnyAtGate(plan.view),
      )}
      onDecide={(choice, note) => {
        if (choice !== 'reject') return plan.decide(choice, note, stops)
      }}
      onAction={(action, legId) => void plan.act(action, legId, stops)}
      {...(runApproved ? { runApproved } : {})}
      keptOut={keptOut}
      {...(onOpenRun ? { onOpenFollowedRun: onOpenRun } : {})}
      removed={removed}
      onAnswer={(legId, q, a) => void plan.answer(legId, q, a)}
      {...(onOpenRun ? { onOpenRun: (row) => onOpenRun(row.runId, row.projectId) } : {})}
      {...(onOpenGroupRun ? { onOpenGroupRun } : {})}
      {...(groupPlanDismissible(plan.view) ? { onDismiss: dismiss } : {})}
      error={plan.error}
    />
  )
}
