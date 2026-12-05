import type { SignOffOutputTestDetail } from 'thefactory-tools/types'
import { SIGN_OFF_OUTPUT_REWRITE_TIMEOUT_MS } from '../utils/groupSignOffConstants'
import type { SignOffOutputDocument, SignOffOutputsData } from '../utils/groupSignOffTypes'
import type { ProcessDeliveryTarget } from '../utils/processDeliveryTypes'
import { client } from './generated/client.gen'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

const targetUrl = (target: ProcessDeliveryTarget): string =>
  target.kind === 'group'
    ? `/api/v1/process-group-runs/${encodeURIComponent(target.groupRunId)}`
    : `/api/v1/process-runs/${encodeURIComponent(target.runId)}`

const outputUrl = (target: ProcessDeliveryTarget, evidenceId: string): string =>
  `${targetUrl(target)}/outputs/${encodeURIComponent(evidenceId)}`

/** A single run's outputs as its own sign-off shows them. */
export async function readRunSignOffOutputs(runId: string): Promise<SignOffOutputsData> {
  const { data } = await client.get({
    url: `${targetUrl({ kind: 'run', runId })}/sign-off/outputs`,
    throwOnError: true,
  })
  return data as SignOffOutputsData
}

export async function readSignOffOutput(
  target: ProcessDeliveryTarget,
  evidenceId: string,
): Promise<SignOffOutputDocument> {
  const { data } = await client.get({ url: outputUrl(target, evidenceId), throwOnError: true })
  return data as SignOffOutputDocument
}

/** Save an edit on the version it started from; the answer is the new version. */
export async function saveSignOffOutput(
  target: ProcessDeliveryTarget,
  evidenceId: string,
  text: string,
): Promise<SignOffOutputDocument> {
  const { data } = await client.put({
    url: outputUrl(target, evidenceId),
    body: { text },
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as SignOffOutputDocument
}

/**
 * Write one output again with its tests at this detail; the answer is the new
 * version. A model writes it, so the call waits up to
 * {@link SIGN_OFF_OUTPUT_REWRITE_TIMEOUT_MS} and no longer.
 */
export async function rewriteSignOffOutput(
  target: ProcessDeliveryTarget,
  evidenceId: string,
  testDetail: SignOffOutputTestDetail,
): Promise<SignOffOutputDocument> {
  const { data } = await client.post({
    url: `${outputUrl(target, evidenceId)}/rewrite`,
    body: { testDetail },
    headers: JSON_HEADERS,
    timeout: SIGN_OFF_OUTPUT_REWRITE_TIMEOUT_MS,
    throwOnError: true,
  })
  return data as SignOffOutputDocument
}
