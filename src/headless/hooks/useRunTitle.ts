import type { ProcessRun } from 'thefactory-tools/types'
import { reviewRunTitle } from '../utils/ticketReviewRun'
import { useColleagueReview } from './useColleagueReview'

/**
 * A run's title as its header says it, kept current: a review run's round is
 * the one it is on now, read from its ticket's review live. Idles for none.
 */
export function useRunTitle(
  run: Pick<ProcessRun, 'title' | 'ticketReview' | 'endedAt'> | undefined,
): string | undefined {
  const subject = run?.ticketReview
  const { review } = useColleagueReview(subject?.groupId, subject?.ticketKey)
  return run ? reviewRunTitle(run, review) : undefined
}
