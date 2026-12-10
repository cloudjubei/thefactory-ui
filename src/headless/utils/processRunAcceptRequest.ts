import type { ProcessRun } from 'thefactory-tools/types'

import type { ProcessRunAcceptRequest } from './processRunAttentionTypes'

/**
 * The request a run's stop waits on a person to accept: its manager held the
 * stop on that request, or was refused the hold before it began, because the
 * request's project accepts by hand, so the stop came to the person. Read off
 * the hold the run remembers letting go or being refused (both recorded as its
 * released hold), for this very stop — the run's own, matched by when it
 * stopped, or a nested run's, by its id. `undefined` for any other stop. Pure.
 */
export function processRunAcceptRequest(
  run: Pick<ProcessRun, 'id' | 'status' | 'park' | 'manager'>,
): ProcessRunAcceptRequest | undefined {
  const park = run.park
  const released = run.manager?.releasedHold
  if (run.status !== 'parked' || !park || !released) return undefined
  if (released.stuck !== 'with-person' || released.dependsOn.kind !== 'feature-request') {
    return undefined
  }
  const thisStop =
    park.childRunId === undefined
      ? released.runId === run.id && released.parkedAt === park.parkedAt
      : released.runId === park.childRunId
  if (!thisStop) return undefined
  const { requestId, projectId } = released.dependsOn
  return { requestId, ...(projectId ? { projectId } : {}) }
}
