import type {
  ProcessDecisionClient,
  ProcessGroupNewProjectPublishing,
} from 'thefactory-tools/types'

import type { GroupPlanRun, GroupPlanView } from '../utils/groupPlanGateTypes'
import { decideProcessGroupPlan, getProcessGroupPlan, getProcessGroupRun } from './generated'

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
 * Decide the whole group's plan at its gate, with the publishing the person
 * chose for its new projects; the answer is the plan as it is now.
 */
export async function sendGroupPlanDecision(
  groupRunId: string,
  choice: 'approve' | 'request-changes' | 'reject',
  note: string | undefined,
  decidedVia: ProcessDecisionClient,
  newProjects: readonly ProcessGroupNewProjectPublishing[],
): Promise<GroupPlanView> {
  const { data } = await decideProcessGroupPlan({
    path: { groupRunId },
    body: {
      choice,
      ...(note ? { note } : {}),
      decidedVia,
      ...(newProjects.length > 0 ? { newProjects: [...newProjects] } : {}),
    },
    throwOnError: true,
  })
  return data as GroupPlanView
}
