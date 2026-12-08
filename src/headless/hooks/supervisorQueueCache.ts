/**
 * What the work-queue chips and the Supervisor button last read per scope,
 * kept for the life of the app rather than of a view, so going back to a list
 * paints at once while the hooks read again behind it. Each hook writes what
 * it reads and what it shows on its way, like `processViewCache`.
 */

import type { WorkQueueScope } from 'thefactory-tools/types'

import { BoundedCache } from '../utils/boundedCache'
import {
  SUPERVISOR_CACHE_CAPACITY,
  WORK_QUEUE_CACHE_CAPACITY,
} from '../utils/supervisorQueueCacheConstants'
import type { SupervisorShown, WorkQueueShown } from '../utils/supervisorQueueCacheTypes'

/** Each scope's work queue as last shown, by {@link supervisorQueueCacheKey}. */
export const workQueueCache = new BoundedCache<WorkQueueShown>(WORK_QUEUE_CACHE_CAPACITY)

/** Each scope's supervisor as last shown, by {@link supervisorQueueCacheKey}. */
export const supervisorCache = new BoundedCache<SupervisorShown>(SUPERVISOR_CACHE_CAPACITY)

/** The cache key of a scope. */
export function supervisorQueueCacheKey(scope: WorkQueueScope): string {
  return JSON.stringify(scope)
}

/** Forget everything — for a sign-out, and for tests. */
export function clearSupervisorQueueCaches(): void {
  workQueueCache.clear()
  supervisorCache.clear()
}
