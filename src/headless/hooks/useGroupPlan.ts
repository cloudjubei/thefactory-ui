import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'

import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { groupPlanMovedBy } from '../utils/groupPlanGate'
import type { GroupPlanState } from '../utils/groupPlanGateTypes'
import { GroupPlanStore } from './groupPlanStore'

export type UseGroupPlan = GroupPlanState & {
  decide: GroupPlanStore['decide']
  reject: GroupPlanStore['reject']
  replan: GroupPlanStore['replan']
  remove: GroupPlanStore['remove']
  runApproved: GroupPlanStore['runApproved']
  act: GroupPlanStore['act']
  answer: GroupPlanStore['answer']
  choose: GroupPlanStore['choose']
}

/**
 * A group run's plan at its one gate, read again whenever `revision` moves on
 * or any of its stories' planning runs moves. Pass no run to read nothing.
 */
export function useGroupPlan(
  groupRunId: string | undefined,
  revision?: string | number,
): UseGroupPlan {
  const { token } = useAuth()
  const { client, ws } = useApi()
  const decidedVia = useRef(client)
  decidedVia.current = client
  const store = useMemo(
    () => (groupRunId ? new GroupPlanStore(groupRunId, () => decidedVia.current) : undefined),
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
  useEffect(() => {
    if (!store || !groupRunId) return undefined
    const onUpdate = (data: unknown) => {
      if (groupPlanMovedBy(store.getState()?.view, groupRunId, data)) void store.refresh()
    }
    const offRun = ws.on('process:run-update', onUpdate)
    const offGroup = ws.on('process:group-run-update', onUpdate)
    const offReconnect = ws.onReconnect(() => void store.refresh())
    return () => {
      offRun()
      offGroup()
      offReconnect()
    }
  }, [ws, store, groupRunId])
  return useMemo(
    () => ({
      ...(state ?? EMPTY),
      decide: store?.decide ?? NO_DECIDE,
      reject: store?.reject ?? NO_DECIDE,
      replan: store?.replan ?? NO_DECIDE,
      remove: store?.remove ?? NO_DECIDE,
      runApproved: store?.runApproved ?? NO_DECIDE,
      act: store?.act ?? NO_DECIDE,
      answer: store?.answer ?? NO_ANSWER,
      choose: store?.choose ?? NO_CHOOSE,
    }),
    [state, store],
  )
}

const EMPTY: GroupPlanState = { view: undefined, loaded: false, error: null }
const NO_SUBSCRIBE = () => () => undefined
const NO_STATE = (): GroupPlanState | undefined => undefined
const NO_DECIDE = async () => false
const NO_ANSWER = async () => false
const NO_CHOOSE = () => undefined
