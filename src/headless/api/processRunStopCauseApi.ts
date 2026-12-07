import type { ProcessManagerCauseMove } from 'thefactory-tools/types'

import type { ProcessStopCauseTaken } from '../utils/processStopCauseTypes'
import { client } from './generated/client.gen'

/**
 * Take a move on a stop caused in another project: fix it there now, or ask
 * that project. `runId` is the top-level run, whose record holds the manager.
 */
export async function takeProcessRunStopCause(
  runId: string,
  move: ProcessManagerCauseMove,
): Promise<ProcessStopCauseTaken> {
  const { data } = await client.post({
    url: `/api/v1/process-runs/${encodeURIComponent(runId)}/stop-cause`,
    body: { move },
    headers: { 'Content-Type': 'application/json' },
    throwOnError: true,
  })
  return data as ProcessStopCauseTaken
}
