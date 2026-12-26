import type { ProcessRun } from 'thefactory-tools/types'

import {
  MISSED_CAUSE,
  MISSED_DETAIL,
  MISSED_PARKED_AT,
  MISSED_RUNS,
  MISSED_SCOPE,
  MISSED_STOPS,
} from '../../src/testing/missedAnswerStops'
import { MANAGER_PICK_RUN } from '../scenes/managerPickFixtures'
import { FixtureRefusal, type FixtureRoutes } from '../scenes/onFixtures'
import { pipelineRoutes } from './pipelinePressesFixtures'

const [LEAD, , LAST] = MISSED_RUNS

export type MissedHow = 'moved-on' | 'failed'

/** The run answered for all three, on its own page: a run each, as a page keeps what it read of one. */
export const missedLeadRun = (how: MissedHow, page: string = how): ProcessRun =>
  ({
    ...MANAGER_PICK_RUN,
    id: `${LEAD.id}-${page}`,
    projectId: MISSED_SCOPE.projectId,
    scope: MISSED_SCOPE,
    title: LEAD.title,
    manager: undefined,
    park: {
      reason: 'step-errored',
      stepId: MANAGER_PICK_RUN.park!.stepId,
      message: MISSED_DETAIL,
      parkedAt: MISSED_PARKED_AT,
    },
  }) as unknown as ProcessRun

/** The page of the run answered for all three: the last run does not take it, as it moved on or as its host failed. */
export const missedRoutes = (how: MissedHow, run = missedLeadRun(how)): FixtureRoutes => {
  const lead = (id: string) => (id === LEAD.id ? run.id : id)
  let shown = run
  return {
    ...pipelineRoutes(run, () => {}),
    '/api/v1/process-runs/{runId}': () => shown,
    '/api/v1/stops': () => ({
      stops: MISSED_STOPS.map((stop) => ({ ...stop, runId: lead(stop.runId) })),
      causes: [{ ...MISSED_CAUSE, leadRunId: run.id, runIds: MISSED_CAUSE.runIds.map(lead) }],
    }),
    'POST /api/v1/process-runs/{runId}/resume': ({ runId }) => {
      if (runId === LAST.id) {
        throw how === 'moved-on'
          ? new FixtureRefusal(409, { error: 'It is at another stop now.', code: 'stop-moved-on' })
          : new FixtureRefusal(500, { error: 'Something went wrong.' })
      }
      if (runId !== run.id) return {}
      shown = {
        ...run,
        status: 'running',
        park: undefined,
        updatedAt: MISSED_PARKED_AT,
      }
      return shown
    },
  }
}

/** The page's run while the run answered for all three works a step of it: stopped only because that one is. */
export const missedParentRun = (how: MissedHow): ProcessRun => {
  const run = missedLeadRun(how, `${how}-nested`)
  const [entry] = run.ledger
  const step = { id: 'feature', name: 'Feature', kind: 'process', processId: 'feature-default' }
  return {
    ...run,
    id: `story-${how}`,
    title: 'Print the recipes',
    plan: { ...run.plan, definitionId: 'story-default', name: 'Story', steps: [step] },
    ledger: [
      { ...entry, stepId: step.id, status: 'running', outcome: undefined, childRunId: run.id },
    ],
    park: { ...run.park!, stepId: step.id, childRunId: run.id },
  } as unknown as ProcessRun
}

/** The page of a run whose nested run was answered for all three. */
export const missedNestedRoutes = (how: MissedHow): FixtureRoutes => {
  const parent = missedParentRun(how)
  const routes = missedRoutes(how, missedLeadRun(how, `${how}-nested`))
  const read = '/api/v1/process-runs/{runId}'
  return {
    ...routes,
    [read]: (path, ...rest) => (path.runId === parent.id ? parent : routes[read]!(path, ...rest)),
  }
}
