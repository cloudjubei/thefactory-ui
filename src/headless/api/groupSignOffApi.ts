import type { ProcessDecisionClient, ProcessGroupRun } from 'thefactory-tools/types'
import { GROUP_SIGN_OFF_TEXT } from '../utils/groupSignOffConstants'
import type {
  GroupReviewHandoffAction,
  GroupSignOffData,
  GroupSignOffDecisionBody,
} from '../utils/groupSignOffTypes'
import type { GroupStops } from '../utils/stopKeyTypes'
import type { ChatAttachmentFile } from './chatAttachmentUploadTypes'
import {
  addProcessGroupRecordingExtra,
  bringInProcessGroupPushedCommits,
  completeProcessGroupRun,
  deliverProcessGroupReviewHandoff,
  editProcessGroupRecordingExtra,
  getProcessGroupSignOff,
  holdProcessGroupRunComplete,
  removeProcessGroupRecordingExtra,
  resolveProcessGroupLegBase,
  resumeProcessGroupRunComplete,
  retryProcessGroupPullRequests,
  setProcessGroupRecordingLink,
  signOffProcessGroupRun,
  uploadProcessGroupRecordingFile,
} from './generated/sdk.gen'
import type { GetProcessGroupSignOffResponse, TicketRecording } from './generated/types.gen'
import { sendRawFile, type RawFileUploadOptions } from './rawFileUpload'

/** Prefer the ticket recording; adapt older responses that only carry a flat walkthrough. */
function signOffData(
  data: GetProcessGroupSignOffResponse & {
    walkthrough?: TicketRecording['script'][number]['items']
  },
): GroupSignOffData {
  if (data.recording) return data as GroupSignOffData
  const byProject = new Map<string, TicketRecording['script'][number]>()
  for (const item of data.walkthrough ?? []) {
    const leg = byProject.get(item.projectId) ?? { projectId: item.projectId, items: [] }
    leg.items.push(item)
    byProject.set(item.projectId, leg)
  }
  return {
    ...data,
    recording: { script: [...byProject.values()], extras: [], videos: [] },
  } as GroupSignOffData
}

/** A group run's one sign-off. */
export async function readGroupSignOff(groupRunId: string): Promise<GroupSignOffData> {
  const { data } = await getProcessGroupSignOff({ path: { groupRunId }, throwOnError: true })
  return signOffData(data)
}

/** Hand the group's work off for review, on the sign-offs as the person saw them (`stops`). */
export async function deliverGroupReviewHandoff(
  groupRunId: string,
  action: Exclude<GroupReviewHandoffAction, 'resume-tracking'>,
  decidedVia: ProcessDecisionClient,
  stops: GroupStops,
  permalink?: string,
): Promise<GroupSignOffData> {
  const { data } = await deliverProcessGroupReviewHandoff({
    path: { groupRunId },
    body: { action, decidedVia, stops: { ...stops }, ...(permalink ? { permalink } : {}) },
    throwOnError: true,
  })
  return signOffData(data)
}

export async function decideGroupSignOff(
  groupRunId: string,
  { requestedProof, stops, deployLegIds, ...decision }: GroupSignOffDecisionBody,
): Promise<GroupSignOffData> {
  const { data } = await signOffProcessGroupRun({
    path: { groupRunId },
    body: {
      ...decision,
      stops: { ...stops },
      ...(requestedProof ? { requestedProof: [...requestedProof] } : {}),
      ...(deployLegIds?.length ? { deployLegIds: [...deployLegIds] } : {}),
    },
    throwOnError: true,
  })
  return signOffData(data)
}

/**
 * Complete a group run at the sign-offs the person saw (`stops`): the
 * conflicts resolved first, every pull request merged, the ticket moved, then
 * `deployLegIds` deployed.
 */
export async function completeGroupSignOff(
  groupRunId: string,
  {
    decidedVia,
    stops,
    deployLegIds,
  }: { decidedVia: ProcessDecisionClient; stops: GroupStops; deployLegIds?: readonly string[] },
): Promise<ProcessGroupRun> {
  const { data } = await completeProcessGroupRun({
    path: { groupRunId },
    body: {
      decidedVia,
      stops: { ...stops },
      ...(deployLegIds?.length ? { deployLegIds: [...deployLegIds] } : {}),
    },
    throwOnError: true,
  })
  return data
}

/** Hold the final steps of a group run's Complete: nothing more is approved or merged. */
export async function holdGroupSignOffComplete(
  groupRunId: string,
  body: { decidedVia: ProcessDecisionClient },
): Promise<ProcessGroupRun> {
  const { data } = await holdProcessGroupRunComplete({
    path: { groupRunId },
    body,
    throwOnError: true,
  })
  return data
}

/** Resume a held Complete from where it was. */
export async function resumeGroupSignOffComplete(
  groupRunId: string,
  body: { decidedVia: ProcessDecisionClient },
): Promise<ProcessGroupRun> {
  const { data } = await resumeProcessGroupRunComplete({
    path: { groupRunId },
    body,
    throwOnError: true,
  })
  return data
}

/** Try again what failed of an approved sign-off. */
export async function retryGroupSignOff(groupRunId: string): Promise<GroupSignOffData> {
  const { data } = await retryProcessGroupPullRequests({
    path: { groupRunId },
    throwOnError: true,
  })
  return signOffData(data)
}

/**
 * Bring in what someone else pushed: a refused push tried again on top of it,
 * and each repo at its sign-off with commits pushed since publish — only
 * `legId`'s when named, at the sign-off it was asked at (`parkedAt`) — as the
 * person's decision on `decidedVia`.
 */
export async function bringInGroupSignOffPushed(
  groupRunId: string,
  asked: { legId?: string; parkedAt?: number; decidedVia?: ProcessDecisionClient } = {},
): Promise<GroupSignOffData> {
  const { data } = await bringInProcessGroupPushedCommits({
    path: { groupRunId },
    query: asked,
    throwOnError: true,
  })
  return signOffData(data)
}

/** Bring one leg's base in on its branch under review: an agent resolves the conflicts and the same pull request is updated. */
export async function resolveGroupSignOffLegBase(
  groupRunId: string,
  legId: string,
  decidedVia: ProcessDecisionClient,
): Promise<GroupSignOffData> {
  const { data } = await resolveProcessGroupLegBase({
    path: { groupRunId, legId },
    body: { decidedVia },
    throwOnError: true,
  })
  return signOffData(data)
}

/** Save the ticket's primary Loom link. The answer is the recording; nothing is posted or decided. */
export async function saveGroupRecordingLink(
  groupRunId: string,
  url: string,
): Promise<TicketRecording> {
  const { data } = await setProcessGroupRecordingLink({
    path: { groupRunId },
    body: { url },
    throwOnError: true,
  })
  return data
}

/** Add an optional Loom link. The answer is the recording; nothing is posted or decided. */
export async function addGroupRecordingExtra(
  groupRunId: string,
  body: { url: string; label?: string },
): Promise<TicketRecording> {
  const { data } = await addProcessGroupRecordingExtra({
    path: { groupRunId },
    body,
    throwOnError: true,
  })
  return data
}

/** Change one extra. An empty label clears it. The answer is the recording. */
export async function editGroupRecordingExtra(
  groupRunId: string,
  extraId: string,
  body: { url?: string; label?: string },
): Promise<TicketRecording> {
  const { data } = await editProcessGroupRecordingExtra({
    path: { groupRunId, extraId },
    body,
    throwOnError: true,
  })
  return data
}

/** Remove one extra. The answer is the recording; the others stay in saved order. */
export async function removeGroupRecordingExtra(
  groupRunId: string,
  extraId: string,
): Promise<TicketRecording> {
  const { data } = await removeProcessGroupRecordingExtra({
    path: { groupRunId, extraId },
    throwOnError: true,
  })
  return data
}

/**
 * File a video on the ticket's report. A web file uses the generated route.
 * A native pick is a uri, which that route's Blob body cannot carry, so it
 * goes through the same raw upload the walkthrough already uses. Neither
 * fills {{loom}} nor adds a Slack attachment.
 */
export async function uploadGroupRecordingFile(
  groupRunId: string,
  file: ChatAttachmentFile,
  options: RawFileUploadOptions,
): Promise<TicketRecording> {
  if ('blob' in file) {
    const { data } = await uploadProcessGroupRecordingFile({
      path: { groupRunId },
      query: { name: file.name },
      body: file.blob,
      throwOnError: true,
    })
    return data
  }
  return sendRawFile(
    `/api/v1/process-group-runs/${encodeURIComponent(groupRunId)}/recording/file?name=${encodeURIComponent(file.name)}`,
    file,
    options,
    {
      failed: GROUP_SIGN_OFF_TEXT.recordingUploadFailed,
      noUriSender: GROUP_SIGN_OFF_TEXT.recordingUploadNoSender,
    },
  )
}
