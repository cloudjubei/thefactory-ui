import { readReviewEvidenceMediaUrl } from '../api/reviewEvidenceMediaApi'
import { useEvidenceGrantUrl } from './useEvidenceGrantUrl'

export type UseReviewEvidenceMediaUrl = {
  url: string | undefined
  loading: boolean
  error: boolean
}

/** A streaming/download URL for a recording or file, never the media bytes. */
export function useReviewEvidenceMediaUrl(
  projectId: string | undefined,
  evidenceId: string | undefined,
): UseReviewEvidenceMediaUrl {
  const { url, loading, error } = useEvidenceGrantUrl(
    projectId,
    evidenceId,
    readReviewEvidenceMediaUrl,
  )
  return { url, loading, error }
}
