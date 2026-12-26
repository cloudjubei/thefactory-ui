import type { ProcessGroupRun } from 'thefactory-tools/types'

import { FixtureRefusal, type FixtureRoutes } from '../scenes/onFixtures'
import { STALE_ANSWER } from './pipelinePressesFixtures'

/** A group run stopped again, at `parkedAt`. */
export const groupStoppedAt = (run: ProcessGroupRun, parkedAt: number): ProcessGroupRun => ({
  ...run,
  park: { ...run.park!, parkedAt },
  updatedAt: run.updatedAt + 1,
})

/**
 * The reads of a group run's page. An answer goes on; with `next`, the first
 * finds the group run at that stop already and is refused.
 */
export const groupPipelineRoutes = (
  run: ProcessGroupRun,
  sent: (body: unknown) => void,
  next?: ProcessGroupRun,
): FixtureRoutes => {
  let shown = run
  return {
    '/api/v1/process-group-runs/{groupRunId}': () => shown,
    'POST /api/v1/process-group-runs/{groupRunId}/resume': (_, __, body) => {
      sent(body)
      if (!next || shown === next) return { ...run, status: 'running', park: undefined }
      shown = next
      throw new FixtureRefusal(409, { error: STALE_ANSWER, code: 'stop-moved-on' })
    },
  }
}
