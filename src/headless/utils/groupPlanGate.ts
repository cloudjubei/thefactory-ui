import { PROCESS_PLAN_GATE_STEP_ID } from 'thefactory-tools/constants'

import { planGateFeatureViews } from './planGateChanges'
import { storyPlanDecisions, storyPlanGateView } from './storyPlanGate'
import type { PlanDismissal } from './planDismissalTypes'
import type { StoryPlanDecision } from './storyPlanGateTypes'
import type { GroupPlanLegRow, GroupPlanPhase, GroupPlanView } from './groupPlanGateTypes'

const ENDED_WITHOUT = ['failed', 'cancelled', 'missing']

/**
 * Where a group's plan stands: rejected once any story's planning ended
 * without its plan, stopped once its group run ended while the plan was
 * decided, apply-failed where a story's plan could not be applied,
 * approved once every plan is applied, ready once every story waits at its
 * plan gate, revising while a planner works a requested change in, planning
 * otherwise. Pure.
 */
export function groupPlanPhase(view: GroupPlanView): GroupPlanPhase {
  const { legs } = view
  if (legs.some((l) => ENDED_WITHOUT.includes(l.status))) return 'rejected'
  if (view.ended) return 'stopped'
  if (legs.some((l) => l.park && l.park.stepId !== PROCESS_PLAN_GATE_STEP_ID)) return 'apply-failed'
  if (legs.length > 0 && legs.every((l) => l.status === 'succeeded')) return 'approved'
  if (legs.length > 0 && legs.every((l) => l.park?.stepId === PROCESS_PLAN_GATE_STEP_ID)) {
    return 'ready'
  }
  return legs.some((l) => (l.plan?.changeRequests.length ?? 0) > 0) ? 'revising' : 'planning'
}

/** The group gate's three answers, once the whole group waits there — held while one goes. Pure. */
export function groupPlanDecisions(
  phase: GroupPlanPhase,
  deciding: string | undefined,
): StoryPlanDecision[] {
  return phase === 'apply-failed' ? [] : storyPlanDecisions(phase, deciding)
}

/**
 * Every story of the group's plan, in every project, with its project's name,
 * its plan and each feature the plan adds or changes, field by field. Pure.
 */
export function groupPlanLegRows(
  view: GroupPlanView,
  projectNames: Readonly<Record<string, string>>,
): GroupPlanLegRow[] {
  return view.legs.map((l) => ({
    legId: l.legId,
    projectId: l.projectId,
    projectName: projectNames[l.projectId] ?? l.projectId,
    storyId: l.storyId,
    title: l.title,
    runId: l.runId,
    ...(l.plan ? { view: storyPlanGateView({ view: l.plan }) } : {}),
    ...(l.plan && l.featureChanges ? { changes: planGateFeatureViews(l.featureChanges) } : {}),
    ...(l.park && l.park.stepId !== PROCESS_PLAN_GATE_STEP_ID ? { stopped: l.park.message } : {}),
  }))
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

/** Whether a live update moves a group's plan on: its group run, or any of its stories' planning runs. Pure. */
export function groupPlanMovedBy(
  view: GroupPlanView | undefined,
  groupRunId: string,
  update: unknown,
): boolean {
  if (!view || !update || typeof update !== 'object') return false
  const { runId, groupRunId: group } = update as { runId?: unknown; groupRunId?: unknown }
  if (group === groupRunId) return true
  return typeof runId === 'string' && view.legs.some((l) => l.runId === runId)
}

/** Whether the person can dismiss a group's plan: once its group run ended without the plan going ahead. Pure. */
export function groupPlanDismissible(view: GroupPlanView): boolean {
  return view.ended === true
}

/** A group's plan line, dismissed: kept on its group run, by its group run. Pure. */
export function groupPlanDismissal(groupRunId: string): PlanDismissal {
  return { key: groupRunId, runId: groupRunId, on: 'group-run' }
}
