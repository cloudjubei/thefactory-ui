import { PROCESS_PLAN_GATE_STEP_ID } from 'thefactory-tools/constants'
import type { ProcessDecisionClient } from 'thefactory-tools/types'

import {
  GROUP_PLAN_ACTION_LABELS,
  GROUP_PLAN_CONFIRM_COPY,
  GROUP_PLAN_REMOVED_LINES,
} from './groupPlanGateConstants'
import type {
  GroupPlanActing,
  GroupPlanAction,
  GroupPlanActionView,
  GroupPlanConfirmView,
  GroupPlanLegStanding,
  GroupPlanLegView,
  GroupPlanPhase,
  GroupPlanRemovedLegView,
  GroupPlanRemovedRow,
  GroupPlanView,
} from './groupPlanGateTypes'

/** Whether a story of the group's plan waits at its plan gate. Pure. */
export function groupPlanLegAtGate(leg: Pick<GroupPlanLegView, 'park'>): boolean {
  return leg.park?.stepId === PROCESS_PLAN_GATE_STEP_ID
}

/** Whether any story of the group's plan waits at its plan gate. Pure. */
export function groupPlanAnyAtGate(view: GroupPlanView): boolean {
  return view.legs.some(groupPlanLegAtGate)
}

function titleOf(view: GroupPlanView, legId: string): string {
  return (
    view.legs.find((l) => l.legId === legId)?.title ??
    view.removedLegs?.find((l) => l.legId === legId)?.title ??
    legId
  )
}

function actionView(
  action: GroupPlanAction,
  acting: GroupPlanActing | undefined,
  legId: string | undefined,
  confirm?: GroupPlanConfirmView,
): GroupPlanActionView {
  return {
    action,
    label: GROUP_PLAN_ACTION_LABELS[action],
    pending: acting?.action === action && acting.legId === legId,
    disabled: acting !== undefined,
    ...(confirm ? { confirm } : {}),
  }
}

/**
 * What the person can do to one story of the group's plan, while the plan is
 * still decided: Reject while it waits at its gate, asked first; once
 * rejected and the group on hold, Replan and Remove — Remove asked first,
 * naming every story that leaves with it. Each held while any action goes. Pure.
 */
export function groupPlanLegActions(
  view: GroupPlanView,
  leg: GroupPlanLegView,
  phase: GroupPlanPhase,
  acting?: GroupPlanActing,
): GroupPlanActionView[] {
  if (view.ended || view.approved) return []
  if (groupPlanLegAtGate(leg)) {
    const c = GROUP_PLAN_CONFIRM_COPY.reject
    return [
      actionView('reject', acting, leg.legId, {
        question: c.question(leg.title),
        lists: [],
        confirm: c.confirm,
        cancel: c.cancel,
      }),
    ]
  }
  if (leg.standing !== 'rejected' || phase !== 'held') return []
  const c = GROUP_PLAN_CONFIRM_COPY.remove
  const leaving = (leg.removesWith ?? []).map((d) => titleOf(view, d.legId))
  return [
    actionView('replan', acting, leg.legId),
    actionView('remove', acting, leg.legId, {
      question: c.question(leg.title),
      lists: leaving.length > 0 ? [{ label: c.leavesWith, names: leaving }] : [],
      confirm: c.confirm,
      cancel: c.cancel,
    }),
  ]
}

/**
 * Run approved legs, while the group is on hold and some story would start:
 * asked first, naming the stories that start and those that leave the group.
 * Absent otherwise. Pure.
 */
export function groupPlanRunApproved(
  view: GroupPlanView,
  acting?: GroupPlanActing,
): GroupPlanActionView | undefined {
  const toRun = view.approvedToRun ?? []
  if (!view.held || view.ended || toRun.length === 0) return undefined
  const c = GROUP_PLAN_CONFIRM_COPY.runApproved
  const leaves = view.legs.filter((l) => !toRun.includes(l.legId)).map((l) => l.title)
  return actionView('run-approved', acting, undefined, {
    question: c.question,
    lists: [
      { label: c.starts, names: toRun.map((id) => titleOf(view, id)) },
      ...(leaves.length > 0 ? [{ label: c.leaves, names: leaves }] : []),
    ],
    confirm: c.confirm,
    cancel: c.cancel,
  })
}

/**
 * Every story that left the group while its plan was on hold, oldest first,
 * with why: removed, not approved when the approved legs ran, or removed with
 * the story it needs — named. Pure.
 */
export function groupPlanRemovedRows(
  view: GroupPlanView,
  projectNames: Readonly<Record<string, string>>,
): GroupPlanRemovedRow[] {
  return (view.removedLegs ?? []).map((r) => ({
    legId: r.legId,
    projectName: projectNames[r.projectId] ?? r.projectId,
    title: r.title,
    reason: r.reason,
    line:
      r.reason === 'dependency-removed'
        ? r.because
          ? GROUP_PLAN_REMOVED_LINES['dependency-removed'](titleOf(view, r.because))
          : GROUP_PLAN_REMOVED_LINES.removed
        : GROUP_PLAN_REMOVED_LINES[r.reason],
  }))
}

function withStanding(
  leg: GroupPlanLegView,
  status: string,
  standing: GroupPlanLegStanding,
): GroupPlanLegView {
  const { park: _park, plan: _plan, featureChanges: _changes, ...rest } = leg
  return { ...rest, status, standing }
}

function approvedToRun(legs: readonly GroupPlanLegView[]): string[] {
  const takenOut = new Set(
    legs
      .filter((l) => l.standing !== 'approved')
      .flatMap((l) => (l.removesWith ?? []).map((d) => d.legId)),
  )
  return legs.filter((l) => l.standing === 'approved' && !takenOut.has(l.legId)).map((l) => l.legId)
}

function settled(view: GroupPlanView, legs: GroupPlanLegView[]): GroupPlanView {
  const { held: _held, approvedToRun: _toRun, ...rest } = view
  if (legs.length === 0) return { ...rest, legs, ended: true }
  const held = legs.some((l) => l.standing === 'rejected')
  return {
    ...rest,
    legs,
    ...(held ? { held: true as const } : {}),
    approvedToRun: approvedToRun(legs),
  }
}

function edited(
  view: GroupPlanView,
  legId: string,
  status: string,
  standing: GroupPlanLegStanding,
): GroupPlanView {
  if (!view.legs.some((l) => l.legId === legId)) return view
  return settled(
    view,
    view.legs.map((l) => (l.legId === legId ? withStanding(l, status, standing) : l)),
  )
}

/** The group's plan with one story's plan rejected, at once: the group on hold. Pure. */
export function withGroupPlanLegRejected(view: GroupPlanView, legId: string): GroupPlanView {
  return edited(view, legId, 'cancelled', 'rejected')
}

/** The group's plan with a rejected story planned again, at once: waiting on its new plan. Pure. */
export function withGroupPlanLegReplanned(view: GroupPlanView, legId: string): GroupPlanView {
  return edited(view, legId, 'running', 'waiting')
}

type Leaving = {
  leg: GroupPlanLegView
  reason: GroupPlanRemovedLegView['reason']
  because?: string
}

function without(
  view: GroupPlanView,
  leaving: readonly Leaving[],
  at: number,
  decidedVia: ProcessDecisionClient,
): { legs: GroupPlanLegView[]; removed: GroupPlanView } {
  const gone = new Set(leaving.map((l) => l.leg.legId))
  const legs = view.legs
    .filter((l) => !gone.has(l.legId))
    .map((l) => {
      const { removesWith, ...rest } = l
      const kept = (removesWith ?? []).filter((d) => !gone.has(d.legId))
      return kept.length > 0 ? { ...rest, removesWith: kept } : rest
    })
  const removedLegs: GroupPlanRemovedLegView[] = [
    ...(view.removedLegs ?? []),
    ...leaving.map(({ leg, reason, because }) => ({
      legId: leg.legId,
      projectId: leg.projectId,
      storyId: leg.storyId,
      title: leg.title,
      planningRunId: leg.runId,
      reason,
      ...(because ? { because } : {}),
      at,
      decidedBy: 'person' as const,
      decidedVia,
    })),
  ]
  return { legs, removed: { ...view, removedLegs } }
}

/**
 * The group's plan with a story removed, at once, and every story that needs
 * it removed with it, naming it; the group stays on hold while a rejected
 * story is left, and ends with none left. Pure.
 */
export function withGroupPlanLegRemoved(
  view: GroupPlanView,
  legId: string,
  at: number,
  decidedVia: ProcessDecisionClient,
): GroupPlanView {
  const leg = view.legs.find((l) => l.legId === legId)
  if (!leg) return view
  const dependents = (leg.removesWith ?? []).flatMap((d) => {
    const dependent = view.legs.find((l) => l.legId === d.legId)
    return dependent
      ? [{ leg: dependent, reason: 'dependency-removed' as const, because: d.because }]
      : []
  })
  const { legs, removed } = without(
    view,
    [{ leg, reason: 'removed' }, ...dependents],
    at,
    decidedVia,
  )
  return settled(removed, legs)
}

/**
 * The group's plan once its approved legs run, at once: every story not
 * approved leaves it, with every approved one that needs one of them, and the
 * hold is off. Pure.
 */
export function withGroupPlanApprovedRun(
  view: GroupPlanView,
  at: number,
  decidedVia: ProcessDecisionClient,
): GroupPlanView {
  const toRun = view.approvedToRun ?? []
  if (!view.held || toRun.length === 0) return view
  const notApproved = view.legs.filter((l) => l.standing !== 'approved')
  const leaving = view.legs
    .filter((l) => !toRun.includes(l.legId))
    .map((leg): Leaving => {
      if (leg.standing !== 'approved') return { leg, reason: 'not-approved' }
      const because = notApproved
        .flatMap((l) => l.removesWith ?? [])
        .find((d) => d.legId === leg.legId)?.because
      return { leg, reason: 'dependency-removed', ...(because ? { because } : {}) }
    })
  const { legs, removed } = without(view, leaving, at, decidedVia)
  const { held: _held, approvedToRun: _toRun, ...released } = removed
  return { ...released, legs }
}
