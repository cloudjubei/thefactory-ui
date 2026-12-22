import type { SignOffEvidenceListing, SignOffEvidenceSettings } from 'thefactory-tools/types'
import { client } from './generated/client.gen'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

const runUrl = (runId: string): string =>
  `/api/v1/process-runs/${encodeURIComponent(runId)}/sign-off/evidence`

/** A run's Evidence section as its sign-off shows it. */
export async function readRunSignOffEvidence(runId: string): Promise<SignOffEvidenceListing> {
  const { data } = await client.get({ url: runUrl(runId), throwOnError: true })
  return data as SignOffEvidenceListing
}

/** Copy a run's filed evidence into its folder and show that folder in Finder; the answer names it. */
export async function revealRunSignOffEvidence(runId: string): Promise<{ folder: string }> {
  const { data } = await client.post({ url: `${runUrl(runId)}/reveal`, throwOnError: true })
  return data as { folder: string }
}

/** Set a group's sign-off evidence setting, or clear it with `null`. */
export async function saveGroupSignOffEvidence(
  groupId: string,
  signOffEvidence: SignOffEvidenceSettings | null,
): Promise<void> {
  await client.patch({
    url: `/api/v1/projects-groups/${encodeURIComponent(groupId)}`,
    body: { signOffEvidence },
    headers: JSON_HEADERS,
    throwOnError: true,
  })
}
