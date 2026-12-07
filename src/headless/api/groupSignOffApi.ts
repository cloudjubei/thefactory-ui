import type { ProcessDecisionClient, ProcessGroupRun } from 'thefactory-tools/types'
import type { GroupSignOffData, GroupSignOffDecisionBody } from '../utils/groupSignOffTypes'
import { client } from './generated/client.gen'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

const groupRunUrl = (groupRunId: string): string =>
  `/api/v1/process-group-runs/${encodeURIComponent(groupRunId)}`

const signOffUrl = (groupRunId: string): string => `${groupRunUrl(groupRunId)}/sign-off`

/** A group run's one sign-off. Written by hand until the SDK is generated from these routes. */
export async function readGroupSignOff(groupRunId: string): Promise<GroupSignOffData> {
  const { data } = await client.get({ url: signOffUrl(groupRunId), throwOnError: true })
  return data as GroupSignOffData
}

export async function decideGroupSignOff(
  groupRunId: string,
  body: GroupSignOffDecisionBody,
): Promise<GroupSignOffData> {
  const { data } = await client.post({
    url: signOffUrl(groupRunId),
    body,
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as GroupSignOffData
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

/** Hold the final steps of a group run's Complete: nothing more is approved or merged. */
export async function holdGroupSignOffComplete(
  groupRunId: string,
  body: { decidedVia: ProcessDecisionClient },
): Promise<ProcessGroupRun> {
  const { data } = await client.post({
    url: `${groupRunUrl(groupRunId)}/complete/hold`,
    body,
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as ProcessGroupRun
}

/** Resume a held Complete from where it was. */
export async function resumeGroupSignOffComplete(
  groupRunId: string,
  body: { decidedVia: ProcessDecisionClient },
): Promise<ProcessGroupRun> {
  const { data } = await client.post({
    url: `${groupRunUrl(groupRunId)}/complete/resume`,
    body,
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as ProcessGroupRun
}

/** Take a cancelled group run back up, its legs with it. */
export async function reviveGroupRun(
  groupRunId: string,
  body: { decidedVia: ProcessDecisionClient },
): Promise<ProcessGroupRun> {
  const { data } = await client.post({
    url: `${groupRunUrl(groupRunId)}/revive`,
    body,
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as ProcessGroupRun
}

/** Try again what failed of an approved sign-off. */
export async function retryGroupSignOff(groupRunId: string): Promise<GroupSignOffData> {
  const { data } = await client.post({
    url: `${signOffUrl(groupRunId)}/retry`,
    throwOnError: true,
  })
  return data as GroupSignOffData
}

/** Try again what failed, what someone else pushed to a repo's branch brought in first. */
export async function bringInGroupSignOffPushed(groupRunId: string): Promise<GroupSignOffData> {
  const { data } = await client.post({
    url: `${signOffUrl(groupRunId)}/bring-in-pushed`,
    throwOnError: true,
  })
  return data as GroupSignOffData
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
