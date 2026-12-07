import { useCallback, useEffect, useSyncExternalStore } from 'react'

import { useJiraMoveAskStore } from '../contexts/JiraMoveAskContext'
import type { TicketMoveAskState } from '../utils/ticketStatusMoveTypes'

const IDLE: TicketMoveAskState = { kind: 'idle' }

const noStore = () => () => undefined

/**
 * Where a Jira status move's ask leads, as the host read it beside the ask:
 * read once per ask for as long as the session lasts. Nothing is read without
 * an `actionId`, so a row with no ask behind it stays as it is.
 */
export function useJiraMoveAsk(actionId: string | undefined): TicketMoveAskState {
  const store = useJiraMoveAskStore()
  const getState = useCallback(
    () => (actionId ? store.getState(actionId) : IDLE),
    [store, actionId],
  )
  useEffect(() => {
    if (actionId) store.request(actionId)
  }, [store, actionId])
  return useSyncExternalStore(actionId ? store.subscribe : noStore, getState, getState)
}
