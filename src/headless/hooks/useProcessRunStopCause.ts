import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ProcessManagerCauseMove, ProcessRun } from 'thefactory-tools/types'

import { useOptionalApi } from '../api/ApiContext'
import { extractErrorMessage } from '../api/errorMessage'
import { takeProcessRunStopCause } from '../api/processRunStopCauseApi'
import { processStopCauseRequestId, processStopCauseView } from '../utils/processStopCause'
import { PROCESS_STOP_CAUSE_COPY } from '../utils/processStopCauseConstants'
import type { ProcessStopCausePending, ProcessStopCauseView } from '../utils/processStopCauseTypes'
import {
  featureRequestsSnapshot,
  requestById,
  subscribeFeatureRequests,
} from './featureRequestsStore'
import { holdFeatureRequests } from './useCrossProjectRequests'

export type UseProcessRunStopCause = {
  view: ProcessStopCauseView | undefined
  /** A move is on its way. */
  busy: boolean
  /** Why the last move was refused; the offer is back. */
  error: string | null
  /** Take a move: the card waits at once, and offers the moves again with the reason if refused. */
  take: (move: ProcessManagerCauseMove) => void
}

/**
 * The stop-cause card of a run: its view off the top-level run (`root`), the
 * run whose stop it is (`holder`) and the request it waits on, kept current
 * from the shared request feed while there is one — and its two moves, taken
 * optimistically, a repeat press doing nothing while one is on its way.
 */
export function useProcessRunStopCause(
  root: Pick<ProcessRun, 'id' | 'manager'> | undefined,
  holder: Pick<ProcessRun, 'id' | 'park'> | undefined,
  projectTitle?: (projectId: string) => string | undefined,
): UseProcessRunStopCause {
  const ws = useOptionalApi()?.ws
  const [pending, setPending] = useState<ProcessStopCausePending | undefined>()
  const [error, setError] = useState<string | null>(null)
  const inFlight = useRef(false)
  const requestId = processStopCauseRequestId(root, holder, pending)
  const snapshot = useSyncExternalStore(
    subscribeFeatureRequests,
    featureRequestsSnapshot,
    featureRequestsSnapshot,
  )
  const watching = requestId !== undefined
  useEffect(() => (ws && watching ? holdFeatureRequests(ws) : undefined), [ws, watching])
  const request = requestId ? requestById(snapshot, requestId) : undefined

  const rootId = root?.id
  const holderId = holder?.id
  const parkedAt = holder?.park?.parkedAt
  const take = useCallback(
    (move: ProcessManagerCauseMove) => {
      if (inFlight.current || !rootId || !holderId || parkedAt === undefined) return
      const token = { runId: holderId, parkedAt, move }
      inFlight.current = true
      setError(null)
      setPending(token)
      takeProcessRunStopCause(rootId, move)
        .then(
          (taken) => setPending({ ...token, taken }),
          (err: unknown) => {
            setPending(undefined)
            setError(extractErrorMessage(err, PROCESS_STOP_CAUSE_COPY.failed))
          },
        )
        .finally(() => {
          inFlight.current = false
        })
    },
    [rootId, holderId, parkedAt],
  )

  return {
    view: processStopCauseView({
      root,
      holder,
      ...(request ? { request } : {}),
      ...(pending ? { pending } : {}),
      ...(projectTitle ? { projectTitle } : {}),
    }),
    busy: pending !== undefined && pending.taken === undefined,
    error,
    take,
  }
}
