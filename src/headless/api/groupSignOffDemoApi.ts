import type { ProcessDecisionClient } from 'thefactory-tools/types'

import type { GroupSignOffDemoData } from '../utils/groupSignOffDemoTypes'
import { client } from './generated/client.gen'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

const demoUrl = (groupRunId: string): string =>
  `/api/v1/process-group-runs/${encodeURIComponent(groupRunId)}/demo`

/** A group run's demo for the recording, and whether one can be asked for. Written by hand like the sign-off's. */
export async function readGroupSignOffDemo(groupRunId: string): Promise<GroupSignOffDemoData> {
  const { data } = await client.get({ url: demoUrl(groupRunId), throwOnError: true })
  return data as GroupSignOffDemoData
}

/** Ask for a demo branch per chosen repo, on top of the pull requests. */
export async function buildGroupSignOffDemo(
  groupRunId: string,
  body: { note: string; legIds: string[]; decidedVia: ProcessDecisionClient },
): Promise<GroupSignOffDemoData> {
  const { data } = await client.post({
    url: demoUrl(groupRunId),
    body,
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as GroupSignOffDemoData
}

/** Build the demo again on the moved pull requests, failed repos afresh. */
export async function rebuildGroupSignOffDemo(groupRunId: string): Promise<GroupSignOffDemoData> {
  const { data } = await client.post({ url: `${demoUrl(groupRunId)}/rebuild`, throwOnError: true })
  return data as GroupSignOffDemoData
}

/** Stop the demo's build. */
export async function stopGroupSignOffDemo(groupRunId: string): Promise<GroupSignOffDemoData> {
  const { data } = await client.post({ url: `${demoUrl(groupRunId)}/stop`, throwOnError: true })
  return data as GroupSignOffDemoData
}

/** Delete the demo branches. */
export async function deleteGroupSignOffDemo(groupRunId: string): Promise<GroupSignOffDemoData> {
  const { data } = await client.delete({ url: demoUrl(groupRunId), throwOnError: true })
  return data as GroupSignOffDemoData
}
