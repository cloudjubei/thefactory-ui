import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { ticketFeedbackCard } from '../utils/ticketFeedback'
import type {
  TicketFeedbackAskOptions,
  TicketFeedbackCardView,
  TicketFeedbackLeg,
} from '../utils/ticketFeedbackTypes'
import { TicketFeedbackStore } from './ticketFeedbackStore'

export type UseTicketFeedback = {
  /** The card; undefined until read, or while nothing was posted. */
  card: TicketFeedbackCardView | undefined
  /** Send one repo back with an item, once confirmed. Resolves `false` when refused. */
  askForChanges: (itemId: string, options: TicketFeedbackAskOptions) => Promise<boolean>
}

/**
 * What colleagues wrote back on a group run's posted ticket update, read again
 * whenever `revision` moves on. `legs` are the repos that can be sent back.
 * Pass no id to read nothing.
 */
export function useTicketFeedback(
  groupRunId: string | undefined,
  legs: readonly TicketFeedbackLeg[],
  revision?: string | number,
): UseTicketFeedback {
  const { token } = useAuth()
  const { client } = useApi()
  const decidedVia = useRef(client)
  decidedVia.current = client
  const store = useMemo(
    () => (groupRunId ? new TicketFeedbackStore(groupRunId, () => decidedVia.current) : undefined),
    [groupRunId],
  )
  const state = useSyncExternalStore(
    store?.subscribe ?? NO_SUBSCRIBE,
    store?.getState ?? NO_STATE,
    store?.getState ?? NO_STATE,
  )

  useEffect(() => {
    if (token && store) void store.refresh()
  }, [token, store, revision])

  return useMemo(
    () => ({
      card: state ? ticketFeedbackCard(state, legs, Date.now()) : undefined,
      askForChanges: store?.askForChanges ?? NO_ASK,
    }),
    [state, store, legs],
  )
}

const NO_SUBSCRIBE = () => () => undefined
const NO_STATE = () => undefined
const NO_ASK = async () => false
