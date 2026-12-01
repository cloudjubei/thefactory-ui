import type {
  BackgroundJobCancelOutcome,
  BackgroundJobOwnerKey,
  BackgroundJobView,
} from '../utils/backgroundJobRowTypes'
import { cancelBackgroundJob, listBackgroundJobs, type BackgroundJobFilter } from './generated'

/** The background jobs of every running agent, newest first, or those the filter names. */
export async function readBackgroundJobs(
  filter: BackgroundJobFilter = {},
): Promise<BackgroundJobView[]> {
  const { data } = await listBackgroundJobs({
    ...(Object.keys(filter).length > 0 ? { query: filter } : {}),
    throwOnError: true,
  })
  return data
}

/**
 * Cancel a running job for the person, with their reason: its agent is told
 * who cancelled it and why. `already-ended` answers the job as it ended.
 */
export async function cancelRunningBackgroundJob(
  jobId: string,
  owner: BackgroundJobOwnerKey,
  reason: string,
): Promise<BackgroundJobCancelOutcome> {
  const { data } = await cancelBackgroundJob({
    path: { jobId },
    body: { ...owner, reason },
    throwOnError: true,
  })
  return data
}
