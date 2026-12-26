import type { ProcessDecisionClient, ProcessRun } from 'thefactory-tools/types'

import { client } from './generated/client.gen'

/**
 * Bring in what someone else pushed to a run's published branch, then carry on
 * bringing its work in: for the stop it was asked at (`parkedAt`), when it is at one.
 */
export async function bringInProcessRunPushed(
  runId: string,
  decidedVia: ProcessDecisionClient,
  parkedAt?: number,
): Promise<ProcessRun> {
  const { data } = await client.post({
    url: `/api/v1/process-runs/${encodeURIComponent(runId)}/bring-in-pushed`,
    body: { decidedVia, ...(parkedAt === undefined ? {} : { parkedAt }) },
    headers: { 'Content-Type': 'application/json' },
    throwOnError: true,
  })
  return data as ProcessRun
}
