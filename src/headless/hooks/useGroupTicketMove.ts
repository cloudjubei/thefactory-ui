import { useCallback, useEffect, useState } from 'react'

import { getProcessGroupRunTicketMove, retryProcessGroupRunTicketMove } from '../api/generated'
import { groupTicketMoveFailedLine, groupTicketMoveRows } from '../utils/groupTicketMove'
import type { GroupTicketMoveRow, GroupTicketMoveView } from '../utils/groupTicketMoveTypes'

export type UseGroupTicketMove = {
  /** One line per ticket whose move was tried; none hides the section. */
  rows: GroupTicketMoveRow[]
  /** A Retry is waiting on the tracker. */
  retrying: boolean
  /** What a failed Retry left, in one red line; null when none failed. */
  error: string | null
  /** Try the refused moves again: shown as moved at once, put back when it fails. */
  retry: () => void
}

/**
 * A finished group run's ticket moves, read again whenever `revision` — the
 * run's update time — changes, and Retry for the ones the tracker refused.
 */
export function useGroupTicketMove(groupRunId: string, revision: unknown): UseGroupTicketMove {
  const [views, setViews] = useState<GroupTicketMoveView[]>([])
  const [retrying, setRetrying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    getProcessGroupRunTicketMove({ path: { groupRunId }, throwOnError: true }).then(
      ({ data }) => {
        if (live) setViews(data)
      },
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [groupRunId, revision])

  const retry = useCallback(() => {
    setRetrying(true)
    setError(null)
    retryProcessGroupRunTicketMove({ path: { groupRunId }, throwOnError: true }).then(
      ({ data }) => {
        setViews(data)
        setRetrying(false)
        if (data.some((view) => view.move?.moved === false)) {
          setError(groupTicketMoveFailedLine(data))
        }
      },
      () => {
        setRetrying(false)
        setError(groupTicketMoveFailedLine(views))
      },
    )
  }, [groupRunId, views])

  return { rows: groupTicketMoveRows(views, retrying), retrying, error, retry }
}
