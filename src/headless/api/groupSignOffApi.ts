import type { ProcessDecisionClient, ProcessGroupRun } from 'thefactory-tools/types'
import type {
  GroupReviewHandoffAction,
  GroupSignOffData,
  GroupSignOffDecisionBody,
} from '../utils/groupSignOffTypes'
import { client } from './generated/client.gen'
import {
  bringInProcessGroupPushedCommits,
  deliverProcessGroupReviewHandoff,
  getProcessGroupSignOff,
  retryProcessGroupPullRequests,
  signOffProcessGroupRun,
} from './generated/sdk.gen'
import type { GetProcessGroupSignOffResponse } from './generated/types.gen'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

const groupRunUrl = (groupRunId: string): string =>
  `/api/v1/process-group-runs/${encodeURIComponent(groupRunId)}`

function signOffData(data: GetProcessGroupSignOffResponse): GroupSignOffData {
  const legacy = data as typeof data & { walkthrough?: GroupSignOffData['walkthrough'] }
  return {
    ...data,
    walkthrough: data.recording?.script.flatMap((leg) => leg.items) ?? legacy.walkthrough ?? [],
  } as GroupSignOffData
}

/** A group run's one sign-off. */
export async function readGroupSignOff(groupRunId: string): Promise<GroupSignOffData> {
  const { data } = await getProcessGroupSignOff({ path: { groupRunId }, throwOnError: true })
  return signOffData(data)
}

export async function deliverGroupReviewHandoff(
  groupRunId: string,
  action: GroupReviewHandoffAction,
  decidedVia: ProcessDecisionClient,
): Promise<GroupSignOffData> {
  const { data } = await deliverProcessGroupReviewHandoff({
    path: { groupRunId },
    body: { action, decidedVia },
    throwOnError: true,
  })
  return signOffData(data)
}

export async function decideGroupSignOff(
  groupRunId: string,
  { requestedProof, ...decision }: GroupSignOffDecisionBody,
): Promise<GroupSignOffData> {
  const { data } = await signOffProcessGroupRun({
    path: { groupRunId },
    body: { ...decision, ...(requestedProof ? { requestedProof: [...requestedProof] } : {}) },
    throwOnError: true,
  })
  return signOffData(data)
}

/** Complete a group run at its sign-off: the conflicts resolved first, every pull request merged, the ticket moved. */
export async function completeGroupSignOff(
  groupRunId: string,
  body: { decidedVia: ProcessDecisionClient },
): Promise<ProcessGroupRun> {
  const { data } = await client.post({
    url: `${groupRunUrl(groupRunId)}/complete`,
    body,
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as ProcessGroupRun
}

/** Try again what failed of an approved sign-off. */
export async function retryGroupSignOff(groupRunId: string): Promise<GroupSignOffData> {
  const { data } = await retryProcessGroupPullRequests({
    path: { groupRunId },
    throwOnError: true,
  })
  return signOffData(data)
}

/** Try again what failed, what someone else pushed to a repo's branch brought in first. */
export async function bringInGroupSignOffPushed(groupRunId: string): Promise<GroupSignOffData> {
  const { data } = await bringInProcessGroupPushedCommits({
    path: { groupRunId },
    throwOnError: true,
  })
  return signOffData(data)
}

/** An attachment's bytes, through the bearer-authenticated client: a plain link would be refused. */
export async function readSignOffAttachment(downloadPath: string): Promise<ArrayBuffer> {
  const { data } = await client.instance.get<ArrayBuffer>(`/api/v1${downloadPath}`, {
    baseURL: client.getConfig().baseURL ?? '',
    responseType: 'arraybuffer',
    timeout: 0,
  })
  return data
}
