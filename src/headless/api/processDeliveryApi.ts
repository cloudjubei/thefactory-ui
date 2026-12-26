import { processDeliveryPath } from '../utils/processDelivery'
import type { ProcessDecisionClient } from 'thefactory-tools/types'
import type {
  ProcessDeliveryData,
  ProcessDeliveryTarget,
  ProcessGroupPublishBody,
  ProcessPublishBody,
} from '../utils/processDeliveryTypes'
import { client } from './generated/client.gen'
import { resolveProcessRunBase } from './generated/sdk.gen'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

const deliveryUrl = (target: ProcessDeliveryTarget): string =>
  `/api/v1${processDeliveryPath(target)}/delivery`

/** A run's or a group run's delivery. Written by hand until the SDK is generated from these routes. */
export async function readProcessDelivery(
  target: ProcessDeliveryTarget,
): Promise<ProcessDeliveryData> {
  const { data } = await client.get({ url: deliveryUrl(target), throwOnError: true })
  return data as ProcessDeliveryData
}

/** Keep the publish card's edits; the answer is the delivery with them. */
export async function saveProcessPublishEdits(
  target: ProcessDeliveryTarget,
  body: ProcessPublishBody,
): Promise<ProcessDeliveryData> {
  const { data } = await client.put({
    url: deliveryUrl(target),
    body,
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as ProcessDeliveryData
}

/** Publish every leg of a group run waiting at its publish gate, with the card's edits. */
export async function publishProcessGroup(
  groupRunId: string,
  body: ProcessGroupPublishBody,
): Promise<ProcessDeliveryData> {
  const { data } = await client.post({
    url: `/api/v1${processDeliveryPath({ kind: 'group', groupRunId })}/publish`,
    body,
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as ProcessDeliveryData
}

const whenReadyUrl = (runId: string): string =>
  `/api/v1${processDeliveryPath({ kind: 'run', runId })}/publish-when-ready`

/** Publish a run once the work it was started on top of allows, as the person on their app; at once when nothing holds it back. */
export async function publishProcessRunWhenReady(
  runId: string,
  decidedVia: ProcessDecisionClient,
): Promise<ProcessDeliveryData> {
  const { data } = await client.post({
    url: whenReadyUrl(runId),
    body: { decidedVia },
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as ProcessDeliveryData
}

/** Forget the choice to publish a run once it can. */
export async function withdrawProcessRunWhenReady(runId: string): Promise<ProcessDeliveryData> {
  const { data } = await client.delete({ url: whenReadyUrl(runId), throwOnError: true })
  return data as ProcessDeliveryData
}

/** Publish a stopped run's work as it stands, leaving it at its stop (`parkedAt`, where it is known); the answer is its delivery. */
export async function publishProcessRunNow(
  runId: string,
  parkedAt?: number,
): Promise<ProcessDeliveryData> {
  const { data } = await client.post({
    url: `/api/v1${processDeliveryPath({ kind: 'run', runId })}/publish-now`,
    body: parkedAt === undefined ? {} : { parkedAt },
    headers: JSON_HEADERS,
    throwOnError: true,
  })
  return data as ProcessDeliveryData
}

/** Bring a run's base in at its sign-off: an agent resolves the conflicts and the same pull request is updated. */
export async function resolveProcessRunSignOffBase(
  runId: string,
  decidedVia: ProcessDecisionClient,
): Promise<void> {
  await resolveProcessRunBase({ path: { runId }, body: { decidedVia }, throwOnError: true })
}
