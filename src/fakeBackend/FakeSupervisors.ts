import type { WorkQueueScope } from 'thefactory-tools/types'

import type {
  GetProjectSupervisorResponse,
  ListStopsResponse,
  ProcessRunView,
  SetOverseerSupervisorData,
} from '../headless/api/generated/types.gen'
import { FAKE_SUPERVISOR_REMOVED_FIELDS, FAKE_WORK_QUEUE_REFUSED } from './fakeWorkQueueConstants'
import type { FakeWorkRefuse } from './fakeWorkQueueTypes'
import { fakeScopeKey, fakeScopeMissing, fakeScopeProjectIds } from './fakeWorkQueueUtils'
import { FAKE_PROCESS_RUNS } from './fixtures/processRuns'
import { FAKE_SUPERVISOR_ACTIONS, FAKE_SUPERVISOR_STOPS } from './fixtures/supervisor'

type SupervisorRecord = GetProjectSupervisorResponse
type SupervisorChange = SetOverseerSupervisorData['body']

/**
 * Each scope's supervisor — its switch and what it did — and the stops
 * handed to the person, which an answer through the run's resume takes away.
 * Every supervisor starts on, running by rules alone: a switch that still
 * sends a field it no longer takes is refused. One per route table, so each
 * fake server starts from the seed.
 */
export class FakeSupervisors {
  private readonly _enabled = new Map<string, boolean>()
  private _stops: ListStopsResponse['stops'] = [...FAKE_SUPERVISOR_STOPS]
  private readonly _undone = new Map<string, number>()

  read(scope: WorkQueueScope, refuse: FakeWorkRefuse): SupervisorRecord {
    const missing = fakeScopeMissing(scope)
    if (missing) return refuse(404, missing)
    return {
      scope,
      enabled: this._enabled.get(fakeScopeKey(scope)) ?? true,
      actions: FAKE_SUPERVISOR_ACTIONS.map((action) => {
        const undoneAt = this._undone.get(action.id)
        return undoneAt === undefined ? action : { ...action, undoneAt }
      }),
    }
  }

  set(scope: WorkQueueScope, change: SupervisorChange, refuse: FakeWorkRefuse): SupervisorRecord {
    const missing = fakeScopeMissing(scope)
    if (missing) return refuse(404, missing)
    const removed = FAKE_SUPERVISOR_REMOVED_FIELDS.find((field) => field in (change ?? {}))
    if (removed) return refuse(400, FAKE_WORK_QUEUE_REFUSED.removedSupervisorField(removed))
    if (change?.enabled !== undefined) this._enabled.set(fakeScopeKey(scope), change.enabled)
    return this.read(scope, refuse)
  }

  /** Undo a full-auto answer in a project or a group: once, and only full auto's. */
  undo(scope: WorkQueueScope, actionId: string, refuse: FakeWorkRefuse): SupervisorRecord {
    const missing = fakeScopeMissing(scope)
    if (missing) return refuse(404, missing)
    const action = FAKE_SUPERVISOR_ACTIONS.find((a) => a.id === actionId)
    if (scope.kind === 'overseer' || !action) {
      return refuse(404, FAKE_WORK_QUEUE_REFUSED.noSupervisorAction(actionId))
    }
    if (action.kind !== 'full-auto' || this._undone.has(actionId)) {
      return refuse(400, FAKE_WORK_QUEUE_REFUSED.notUndoable)
    }
    this._undone.set(actionId, Date.now())
    return this.read(scope, refuse)
  }

  stops(scope: WorkQueueScope, refuse: FakeWorkRefuse): ListStopsResponse {
    const missing = fakeScopeMissing(scope)
    if (missing) return refuse(404, missing)
    if (scope.kind === 'overseer') return { scope, stops: [...this._stops], causes: [] }
    const projectIds = fakeScopeProjectIds(scope)
    return {
      scope,
      stops: this._stops.filter(
        (stop) =>
          (stop.projectId !== undefined && projectIds.includes(stop.projectId)) ||
          (scope.kind === 'group' &&
            stop.scope.kind === 'group' &&
            stop.scope.groupId === scope.groupId),
      ),
      causes: [],
    }
  }

  resume(runId: string, refuse: FakeWorkRefuse): ProcessRunView {
    const run = FAKE_PROCESS_RUNS.find((held) => held.id === runId)
    if (!run) return refuse(404, FAKE_WORK_QUEUE_REFUSED.noRun(runId))
    this._stops = this._stops.filter((stop) => stop.runId !== runId)
    return run as ProcessRunView
  }
}
