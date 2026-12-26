import type { ProcessDecisionClient } from 'thefactory-tools/types'

import type {
  GroupPlanDecisionSent,
  GroupPlanRun,
  GroupPlanView,
} from '../utils/groupPlanGateTypes'
import type { GroupStops } from '../utils/stopKeyTypes'
import {
  decideProcessGroupPlan,
  getProcessGroupPlan,
  getProcessGroupRun,
  removeProcessGroupPlanLeg,
  replanProcessGroupPlanLeg,
  restoreProcessGroupPlanLeg,
  runApprovedProcessGroupPlanLegs,
} from './generated'

/** A group run's plan while its stories are planned; `undefined` once it is not. */
export async function readGroupPlan(groupRunId: string): Promise<GroupPlanView | undefined> {
  try {
    const { data } = await getProcessGroupPlan({ path: { groupRunId }, throwOnError: true })
    return data as GroupPlanView
  } catch (err) {
    if ((err as { response?: { status?: number } }).response?.status === 404) return undefined
    throw err
  }
}

/** The group run's legs and the projects it creates: the order its plan runs in. */
export async function readGroupPlanRun(groupRunId: string): Promise<GroupPlanRun> {
  const { data } = await getProcessGroupRun({ path: { groupRunId }, throwOnError: true })
  const { legs, newProjects } = data as GroupPlanRun
  return { legs, ...(newProjects ? { newProjects } : {}) }
}

/**
 * Decide the group's plan at its gate — every story still at its gate, or,
 * naming a story, that one's alone (a rejection always names one) — with the
 * publishing the person chose for its new projects, on the plans as they saw
 * them (`stops`); the answer is the plan as
 * it is now.
 */
export async function sendGroupPlanDecision(
  groupRunId: string,
  { choice, note, legId, decidedVia, newProjects, stops }: GroupPlanDecisionSent,
): Promise<GroupPlanView> {
  const { data } = await decideProcessGroupPlan({
    path: { groupRunId },
    body: {
      choice,
      ...(note ? { note } : {}),
      ...(legId ? { legId } : {}),
      decidedVia,
      stops: { ...stops },
      ...(newProjects.length > 0 ? { newProjects: [...newProjects] } : {}),
    },
    throwOnError: true,
  })
  return data as GroupPlanView
}

/** Plan a story of the group again — one rejected, or one whose followed run is over; the answer is the plan as it is now. */
export async function replanGroupPlanLeg(
  groupRunId: string,
  legId: string,
): Promise<GroupPlanView> {
  const { data } = await replanProcessGroupPlanLeg({
    path: { groupRunId, legId },
    throwOnError: true,
  })
  return data as GroupPlanView
}

/**
 * Take a story, and every story that needs it, out of a group whose plan is
 * decided, on the plans as the person saw them (`stops`); the plan as it is now.
 */
export async function removeGroupPlanLeg(
  groupRunId: string,
  legId: string,
  decidedVia: ProcessDecisionClient,
  stops: GroupStops,
): Promise<GroupPlanView> {
  const { data } = await removeProcessGroupPlanLeg({
    path: { groupRunId, legId },
    body: { decidedVia, stops: { ...stops } },
    throwOnError: true,
  })
  return data as GroupPlanView
}

/** Bring a removed story, and every story that left because it needs it, back into the group; the plan as it is now. */
export async function restoreGroupPlanLeg(
  groupRunId: string,
  legId: string,
  decidedVia: ProcessDecisionClient,
): Promise<GroupPlanView> {
  const { data } = await restoreProcessGroupPlanLeg({
    path: { groupRunId, legId },
    body: { decidedVia },
    throwOnError: true,
  })
  return data as GroupPlanView
}

/** Start a group on hold now with only its approved stories, on the plans as the person saw them (`stops`); the plan as it is now. */
export async function runApprovedGroupPlanLegs(
  groupRunId: string,
  decidedVia: ProcessDecisionClient,
  stops: GroupStops,
): Promise<GroupPlanView> {
  const { data } = await runApprovedProcessGroupPlanLegs({
    path: { groupRunId },
    body: { decidedVia, stops: { ...stops } },
    throwOnError: true,
  })
  return data as GroupPlanView
}
