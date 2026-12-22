import { useCallback, useEffect, useMemo, useState } from 'react'
import type { SignOffEvidenceListing } from 'thefactory-tools/types'
import { useAuth } from '../api/AuthContext'
import { extractErrorMessage } from '../api/errorMessage'
import { readRunSignOffEvidence, revealRunSignOffEvidence } from '../api/signOffEvidenceApi'
import { signOffEvidenceSectionView } from '../utils/signOffEvidenceSection'
import { SIGN_OFF_EVIDENCE_SECTION_COPY } from '../utils/signOffEvidenceSectionConstants'
import type { SignOffEvidenceSectionView } from '../utils/signOffEvidenceSectionTypes'

export type UseRunSignOffEvidence = {
  /** The section; undefined while it is read, or while the project's setting is off. */
  section: SignOffEvidenceSectionView | undefined
  /** Copy the filed evidence into its folder and show it in Finder. */
  reveal: () => void
  revealing: boolean
  error: string | null
}

/**
 * A run's Evidence section at its sign-off, read again whenever `revision`
 * moves on. Pass no id to read nothing.
 */
export function useRunSignOffEvidence(
  runId: string | undefined,
  revision?: string | number,
): UseRunSignOffEvidence {
  const { token } = useAuth()
  const [listing, setListing] = useState<SignOffEvidenceListing | undefined>()
  const [revealing, setRevealing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token || !runId) {
      setListing(undefined)
      return
    }
    let live = true
    readRunSignOffEvidence(runId).then(
      (read) => live && setListing(read),
      () => live && setListing(undefined),
    )
    return () => {
      live = false
    }
  }, [token, runId, revision])

  const reveal = useCallback(() => {
    if (!runId) return
    setRevealing(true)
    setError(null)
    revealRunSignOffEvidence(runId)
      .catch((err: unknown) =>
        setError(extractErrorMessage(err, SIGN_OFF_EVIDENCE_SECTION_COPY.revealFailed)),
      )
      .finally(() => setRevealing(false))
  }, [runId])

  const section = useMemo(() => signOffEvidenceSectionView(listing), [listing])
  return { section, reveal, revealing, error }
}
