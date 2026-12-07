import type { WorkQueueScope } from 'thefactory-tools/types'

import type {
  GetProjectSupervisorResponse,
  ListStopsResponse,
  ProcessRunView,
  SetOverseerSupervisorData,
} from '../headless/api/generated/types.gen'
import { FAKE_WORK_QUEUE_REFUSED } from './fakeWorkQueueConstants'
import type { FakeWorkRefuse } from './fakeWorkQueueTypes'
import { fakeScopeKey, fakeScopeMissing, fakeScopeProjectIds } from './fakeWorkQueueUtils'
import { FAKE_PROCESS_RUNS } from './fixtures/processRuns'
import {
  FAKE_SUPERVISOR_ACTIONS,
  FAKE_SUPERVISOR_FALLBACK,
  FAKE_SUPERVISOR_STOPS,
} from './fixtures/supervisor'

type SupervisorRecord = GetProjectSupervisorResponse
type SupervisorModel = NonNullable<SupervisorRecord['fallbackModel']>
type SupervisorChange = SetOverseerSupervisorData['body']
type Switches = { enabled: boolean; agent: boolean; agentModel?: SupervisorModel }

const isModel = (value: unknown): value is SupervisorModel =>
  typeof value === 'object' && value !== null && 'runner' in value

/**
 * Each scope's supervisor — its switch, its agent turns, what it did — the
 * Overseer's fallback model, and the stops handed to the person, which an
 * answer through the run's resume takes away. Every supervisor starts on, the
 * Overseer's with a fallback model. One per route table, so each fake server
 * starts from the seed.
 */
export class FakeSupervisors {
  private readonly _switches = new Map<string, Switches>()
  private _fallback: SupervisorModel | undefined = FAKE_SUPERVISOR_FALLBACK
  private _stops: ListStopsResponse['stops'] = [...FAKE_SUPERVISOR_STOPS]

  read(scope: WorkQueueScope, refuse: FakeWorkRefuse): SupervisorRecord {
    const missing = fakeScopeMissing(scope)
    if (missing) return refuse(404, missing)
    const { enabled, agent, agentModel } = this._switchesOf(scope)
    return {
      scope,
      enabled,
      agent,
      ...(agentModel ? { agentModel } : {}),
      actions: [...FAKE_SUPERVISOR_ACTIONS],
      ...(scope.kind === 'overseer' && this._fallback ? { fallbackModel: this._fallback } : {}),
    }
  }

  set(scope: WorkQueueScope, change: SupervisorChange, refuse: FakeWorkRefuse): SupervisorRecord {
    const missing = fakeScopeMissing(scope)
    if (missing) return refuse(404, missing)
    if (scope.kind === 'overseer' && change.fallbackModel !== undefined) {
      this._fallback = isModel(change.fallbackModel) ? change.fallbackModel : undefined
    }
    const current = this._switchesOf(scope)
    const { agentModel: _old, ...kept } = current
    const agentModel =
      change.agentModel === undefined
        ? current.agentModel
        : isModel(change.agentModel)
          ? change.agentModel
          : undefined
    this._switches.set(fakeScopeKey(scope), {
      ...kept,
      ...(change.enabled !== undefined ? { enabled: change.enabled } : {}),
      ...(change.agent !== undefined ? { agent: change.agent } : {}),
      ...(agentModel ? { agentModel } : {}),
    })
    return this.read(scope, refuse)
  }

  stops(scope: WorkQueueScope, refuse: FakeWorkRefuse): ListStopsResponse {
    const missing = fakeScopeMissing(scope)
    if (missing) return refuse(404, missing)
    if (scope.kind === 'overseer') return { scope, stops: [...this._stops] }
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
    }
  }

  resume(runId: string, refuse: FakeWorkRefuse): ProcessRunView {
    const run = FAKE_PROCESS_RUNS.find((held) => held.id === runId)
    if (!run) return refuse(404, FAKE_WORK_QUEUE_REFUSED.noRun(runId))
    this._stops = this._stops.filter((stop) => stop.runId !== runId)
    return run as ProcessRunView
  }

  private _switchesOf(scope: WorkQueueScope): Switches {
    return this._switches.get(fakeScopeKey(scope)) ?? { enabled: true, agent: true }
  }
}
