import { createReviewEvidenceTryItUrl } from '../api/generated'
import type { ReviewEvidenceMediaUrl } from '../api/reviewEvidenceMediaApi'
import { useEvidenceGrantUrl, type UseEvidenceGrantUrl } from './useEvidenceGrantUrl'

export type UseTryItUrl = UseEvidenceGrantUrl

async function mintTryItUrl(
  projectId: string,
  evidenceId: string,
): Promise<ReviewEvidenceMediaUrl> {
  const { data } = await createReviewEvidenceTryItUrl({
    path: { projectId, evidenceId },
    throwOnError: true,
  })
  return data
}

/**
 * The link a filed page to try opens at, renewed before it expires. The token
 * rides in the path, so the page's own relative files load under it. Pass no
 * evidence id where the page cannot be shown, so no link is minted for it.
 */
export function useTryItUrl(
  projectId: string | undefined,
  evidenceId: string | undefined,
): UseTryItUrl {
  return useEvidenceGrantUrl(projectId, evidenceId, mintTryItUrl)
}
