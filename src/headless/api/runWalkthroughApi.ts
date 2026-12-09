import { LOOM_WALKTHROUGH_TEXT } from '../utils/runWalkthroughConstants'
import type { RunWalkthroughItem, RunWalkthroughRead } from '../utils/runWalkthroughTypes'
import type { ChatAttachmentFile } from './chatAttachmentUploadTypes'
import { client } from './generated/client.gen'
import { sendRawFile, type RawFileUploadOptions } from './rawFileUpload'

const walkthroughUrl = (runId: string): string =>
  `/api/v1/process-runs/${encodeURIComponent(runId)}/walkthrough`

const itemUrl = (runId: string, itemId: string): string =>
  `${walkthroughUrl(runId)}/${encodeURIComponent(itemId)}`

/** What a person records for a run, and whether the work is recorded at sign-off at all. */
export async function readRunWalkthrough(runId: string): Promise<RunWalkthroughRead> {
  const { data } = await client.get({ url: walkthroughUrl(runId), throwOnError: true })
  return data as RunWalkthroughRead
}

export async function attachRunWalkthroughLink(
  runId: string,
  itemId: string,
  url: string,
): Promise<RunWalkthroughItem> {
  const { data } = await client.post({
    url: `${itemUrl(runId, itemId)}/link`,
    body: { url },
    headers: { 'Content-Type': 'application/json' },
    throwOnError: true,
  })
  return data as RunWalkthroughItem
}

/** Send a video or other file as what a person recorded for an item, as the raw request body. */
export function attachRunWalkthroughFile(
  runId: string,
  itemId: string,
  file: ChatAttachmentFile,
  options: RawFileUploadOptions,
): Promise<RunWalkthroughItem> {
  return sendRawFile<RunWalkthroughItem>(
    `${itemUrl(runId, itemId)}/file?name=${encodeURIComponent(file.name)}`,
    file,
    options,
    { failed: LOOM_WALKTHROUGH_TEXT.fileFailed, noUriSender: LOOM_WALKTHROUGH_TEXT.noUriSender },
  )
}
