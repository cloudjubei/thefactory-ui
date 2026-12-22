import type { ProcessResumeChoice, WorkQueueScope } from 'thefactory-tools/types'

import type { ScopeStopsRead } from '../utils/supervisorCauseAskTypes'
import { SUPERVISOR_PANEL_COPY } from '../utils/supervisorPanelConstants'
import type { ScopeStop, SupervisorRecord } from '../utils/supervisorPanelTypes'
import {
  getGroupSupervisor,
  getOverseerSupervisor,
  getProjectSupervisor,
  listStops,
  resumeProcessRun,
  setGroupSupervisor,
  setOverseerSupervisor,
  setProjectSupervisor,
  undoGroupSupervisorAction,
  undoProjectSupervisorAction,
} from './generated'

/** A scope's supervisor: its switch and what it did. */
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

/** Every stop in a scope, why, and what the supervisor makes of it — and the causes its stops share, each asked as one. */
export async function readScopeStops(scope: WorkQueueScope): Promise<ScopeStopsRead> {
  const { data } = await listStops({
    query:
      scope.kind === 'overseer'
        ? { scope: 'overseer' }
        : scope.kind === 'project'
          ? { scope: 'project', id: scope.projectId }
          : { scope: 'group', id: scope.groupId },
    throwOnError: true,
  })
  const read = data as Partial<ScopeStopsRead> & { stops: ScopeStop[] }
  return { stops: read.stops, causes: read.causes ?? [] }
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

/** Answer one run's stop with one of its choices, as the person deciding in `decidedVia`; one the run already left changes nothing. */
export async function answerScopeStop(
  runId: string,
  parkedAt: number,
  choice: ProcessResumeChoice,
  decidedVia: 'web' | 'desktop' | 'mobile',
  note?: string,
): Promise<void> {
  await resumeProcessRun({
    path: { runId },
    body: { choice, parkedAt, decidedVia, ...(note ? { note } : {}) },
    throwOnError: true,
  })
}
