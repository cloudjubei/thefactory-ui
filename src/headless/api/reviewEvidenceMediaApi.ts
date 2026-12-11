import { groupOfEvidenceHome } from '../utils/evidenceHome'
import { client } from './generated/client.gen'

export type ReviewEvidenceMediaUrl = {
  /** Server-relative URL carrying an evidence-scoped, short-lived grant. */
  url: string
  expiresAt: string
}

/**
 * Authenticated grant request; the resulting URL needs no bearer header. `home` is the store
 * the item is filed in: a project's id, or a group's store key ({@link groupOfEvidenceHome}).
 */
export async function readReviewEvidenceMediaUrl(
  home: string,
  evidenceId: string,
): Promise<ReviewEvidenceMediaUrl> {
  const groupId = groupOfEvidenceHome(home)
  const owner = groupId
    ? `groups/${encodeURIComponent(groupId)}`
    : `projects/${encodeURIComponent(home)}`
  const { data } = await client.post({
    url: `/api/v1/${owner}/review-evidence/${encodeURIComponent(evidenceId)}/media-url`,
    throwOnError: true,
  })
  return data as ReviewEvidenceMediaUrl
}
