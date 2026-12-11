import type { ProcessRunModel, WorkQueueScope } from 'thefactory-tools/types'

import { SUPERVISOR_PANEL_COPY } from '../utils/supervisorPanelConstants'
import type { ScopeStop, SupervisorRecord } from '../utils/supervisorPanelTypes'
import {
  getGroupSupervisor,
  getOverseerSupervisor,
  getProjectSupervisor,
  listStops,
  setGroupSupervisor,
  setOverseerSupervisor,
  setProjectSupervisor,
  undoGroupSupervisorAction,
  undoProjectSupervisorAction,
} from './generated'

/** A scope's supervisor: its switch, what it did, and its fallback model. */
export async function readSupervisor(scope: WorkQueueScope): Promise<SupervisorRecord> {
  const { data } =
    scope.kind === 'project'
      ? await getProjectSupervisor({ path: { projectId: scope.projectId }, throwOnError: true })
      : scope.kind === 'group'
        ? await getGroupSupervisor({ path: { groupId: scope.groupId }, throwOnError: true })
        : await getOverseerSupervisor({ throwOnError: true })
  return data as SupervisorRecord
}

/** Switch a scope's supervisor on or off; the answer is its record as it is now. */
export async function switchSupervisor(
  scope: WorkQueueScope,
  enabled: boolean,
): Promise<SupervisorRecord> {
  const body = { enabled }
  const { data } =
    scope.kind === 'project'
      ? await setProjectSupervisor({
          path: { projectId: scope.projectId },
          body,
          throwOnError: true,
        })
      : scope.kind === 'group'
        ? await setGroupSupervisor({ path: { groupId: scope.groupId }, body, throwOnError: true })
        : await setOverseerSupervisor({ body, throwOnError: true })
  return data as SupervisorRecord
}

/** Set the model the Overseer moves a run to on a credit stop; `null` clears it. The answer is its record as it is now. */
export async function setSupervisorFallback(
  fallbackModel: ProcessRunModel | null,
): Promise<SupervisorRecord> {
  const { data } = await setOverseerSupervisor({ body: { fallbackModel }, throwOnError: true })
  return data as SupervisorRecord
}

/** Every stop in a scope, why, and what the supervisor makes of it. */
export async function readScopeStops(scope: WorkQueueScope): Promise<ScopeStop[]> {
  const { data } = await listStops({
    query:
      scope.kind === 'overseer'
        ? { scope: 'overseer' }
        : scope.kind === 'project'
          ? { scope: 'project', id: scope.projectId }
          : { scope: 'group', id: scope.groupId },
    throwOnError: true,
  })
  return (data as { stops: ScopeStop[] }).stops
}

/**
 * Undo an answer full auto gave in a project or a group: it is never given
 * there again and the stop is the person's. The answer is the scope's record
 * as it is now; the Overseer keeps no full-auto answers.
 */
export async function undoSupervisorAction(
  scope: WorkQueueScope,
  actionId: string,
): Promise<SupervisorRecord> {
  if (scope.kind === 'overseer') throw new Error(SUPERVISOR_PANEL_COPY.noUndoHere)
  const { data } =
    scope.kind === 'project'
      ? await undoProjectSupervisorAction({
          path: { projectId: scope.projectId, actionId },
          throwOnError: true,
        })
      : await undoGroupSupervisorAction({
          path: { groupId: scope.groupId, actionId },
          throwOnError: true,
        })
  return data as SupervisorRecord
}
