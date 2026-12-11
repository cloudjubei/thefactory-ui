import type { RunSignOffAttachmentsData } from '../utils/runSignOffAttachmentsTypes'
import {
  getProcessRunSignOffAttachments,
  removeProcessRunSignOffAttachment,
} from './generated/sdk.gen'

/** What a run's sign-off attaches to its pull request and Slack post now. */
export async function readRunSignOffAttachments(runId: string): Promise<RunSignOffAttachmentsData> {
  const { data } = await getProcessRunSignOffAttachments({
    path: { runId },
    throwOnError: true,
  })
  return data as RunSignOffAttachmentsData
}

/** Leave one attachment out of a run's sign-off, its record kept. */
export async function removeRunSignOffAttachment(runId: string, evidenceId: string): Promise<void> {
  await removeProcessRunSignOffAttachment({ path: { runId, evidenceId }, throwOnError: true })
}
