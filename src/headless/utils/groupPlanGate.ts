import { groupPlanLegStopKey } from './stopKey'
import { planGateFeatureViews } from './planGateChanges'
import { storyPlanDecisions, storyPlanGateView } from './storyPlanGate'
import type { PlanDismissal } from './planDismissalTypes'
import type { StoryPlanDecision } from './storyPlanGateTypes'
import { GROUP_PLAN_STANDING_LABELS } from './groupPlanGateConstants'
import { groupPlanAnyAtGate, groupPlanLegActions, groupPlanLegAtGate } from './groupPlanHold'
import type {
  GroupPlanActing,
  GroupPlanLegRow,
  GroupPlanPhase,
  GroupPlanView,
} from './groupPlanGateTypes'

const ENDED_WITHOUT = ['failed', 'cancelled', 'missing']

const decidedOrAtGate = (leg: GroupPlanView['legs'][number]): boolean =>
  leg.status === 'succeeded' || groupPlanLegAtGate(leg)

/**
 * Where a group's plan stands: held while a story's plan is rejected and the
 * group waits on the person, rejected once any story's planning ended
 * without its plan and its group run ended, stopped once its group run ended while the plan was
 * decided, apply-failed where a story's plan could not be applied,
 * approved once every plan is applied, ready once every story not approved yet
 * waits at its plan gate, revising while a planner works a requested change in, planning
 * otherwise. Pure.
 */
export function groupPlanPhase(view: GroupPlanView): GroupPlanPhase {
  const { legs } = view
  if (view.held && !view.ended) return 'held'
  if (legs.some((l) => ENDED_WITHOUT.includes(l.status))) return 'rejected'
  if (view.ended) return 'stopped'
  if (legs.some((l) => l.park && !groupPlanLegAtGate(l))) return 'apply-failed'
  const stories = legs.length + (view.keptOutLegs?.length ?? 0)
  if (stories > 0 && legs.every((l) => l.status === 'succeeded')) return 'approved'
  if (groupPlanAnyAtGate(view) && legs.every(decidedOrAtGate)) return 'ready'
  return legs.some((l) => (l.plan?.changeRequests.length ?? 0) > 0) ? 'revising' : 'planning'
}

/**
 * The group gate's answers for every story still at its gate: Approve & start
 * and Request changes, once no story is planned any more or while it is on
 * hold with a story still at its gate — held while one goes. Reject is each
 * story's own. Pure.
 */
export function groupPlanDecisions(
  phase: GroupPlanPhase,
  deciding: string | undefined,
  anyAtGate = true,
): StoryPlanDecision[] {
  if (phase === 'held' && !anyAtGate) return []
  return phase === 'ready' || phase === 'held'
    ? storyPlanDecisions('ready', deciding).filter((d) => d.choice !== 'reject')
    : []
}

/**
 * Every story of the group's plan, in every project, with its project's name,
 * where its plan stands and what the person can do to it, its plan and each
 * feature the plan adds or changes, field by field. Pure.
 */
export function groupPlanLegRows(
  view: GroupPlanView,
  projectNames: Readonly<Record<string, string>>,
  acting?: GroupPlanActing,
): GroupPlanLegRow[] {
  const phase = groupPlanPhase(view)
  return view.legs.map((l) => {
    const standingLabel = GROUP_PLAN_STANDING_LABELS[l.standing]
    return {
      stop: groupPlanLegStopKey(l),
      legId: l.legId,
      projectId: l.projectId,
      projectName: projectNames[l.projectId] ?? l.projectId,
      storyId: l.storyId,
      title: l.title,
      runId: l.runId,
      standing: l.standing,
      ...(standingLabel ? { standingLabel } : {}),
      actions: groupPlanLegActions(view, l, phase, acting),
      ...(l.plan ? { view: storyPlanGateView({ view: l.plan }) } : {}),
      ...(l.plan && l.featureChanges ? { changes: planGateFeatureViews(l.featureChanges) } : {}),
      ...(l.park && !groupPlanLegAtGate(l) ? { stopped: l.park.message } : {}),
    }
  })
}

/** The group's plan with one story's answer shown at once. Pure. */
export function withGroupPlanAnswer(
  view: GroupPlanView,
  legId: string,
  questionId: string,
  answer: string,
): GroupPlanView {
  return {
    ...view,
    legs: view.legs.map((l) =>
      l.legId === legId && l.plan
        ? {
            ...l,
            plan: {
              ...l.plan,
              questions: l.plan.questions.map((q) => (q.id === questionId ? { ...q, answer } : q)),
            },
          }
        : l,
    ),
  }
}

/** Whether a live update moves a group's plan on: its group run, any of its stories' planning runs, or a run it follows. Pure. */
export function groupPlanMovedBy(
  view: GroupPlanView | undefined,
  groupRunId: string,
  update: unknown,
): boolean {
  if (!view || !update || typeof update !== 'object') return false
  const { runId, groupRunId: group } = update as { runId?: unknown; groupRunId?: unknown }
  if (group === groupRunId) return true
  return (
    typeof runId === 'string' &&
    (view.legs.some((l) => l.runId === runId) ||
      (view.keptOutLegs ?? []).some((k) => k.openRunId === runId))
  )
}

/** Whether the person can dismiss a group's plan: once its group run ended without the plan going ahead. Pure. */
export function groupPlanDismissible(view: GroupPlanView): boolean {
  return view.ended === true
}

/** A group's plan line, dismissed: kept on its group run, by its group run. Pure. */
export function groupPlanDismissal(groupRunId: string): PlanDismissal {
  return { key: groupRunId, runId: groupRunId, on: 'group-run' }
}
