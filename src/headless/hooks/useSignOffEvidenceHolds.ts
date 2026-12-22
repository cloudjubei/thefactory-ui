import { useEffect, useMemo, useState } from 'react'
import type { SignOffEvidenceListing } from 'thefactory-tools/types'
import { useAuth } from '../api/AuthContext'
import { readRunSignOffEvidence } from '../api/signOffEvidenceApi'
import { signOffEvidenceHolds } from '../utils/signOffEvidenceSection'
import type { ParkAnswerHolds } from '../utils/processParkAnswersTypes'

/**
 * What the Evidence sections of several runs — a group's legs — hold back
 * together, read again whenever `revision` moves on. A run that cannot be read
 * holds nothing.
 */
export function useSignOffEvidenceHolds(
  runIds: readonly string[],
  revision?: string | number,
): ParkAnswerHolds {
  const { token } = useAuth()
  const key = runIds.join('\u0000')
  const [listings, setListings] = useState<(SignOffEvidenceListing | undefined)[]>([])

  useEffect(() => {
    if (!token || !key) {
      setListings([])
      return
    }
    let live = true
    void Promise.all(
      key.split('\u0000').map((id) => readRunSignOffEvidence(id).catch(() => undefined)),
    ).then((read) => live && setListings(read))
    return () => {
      live = false
    }
  }, [token, key, revision])

  return useMemo(() => signOffEvidenceHolds(listings), [listings])
}
