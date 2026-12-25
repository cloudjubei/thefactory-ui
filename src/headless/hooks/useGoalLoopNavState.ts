import { useCallback, useEffect, useSyncExternalStore } from 'react'
import type { GoalLoopAnswer } from 'thefactory-tools/types'
import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { readGoalLoop } from '../api/goalLoopApi'
import { goalLoopNavState } from '../utils/goalLoopView'
import { GOAL_LOOP_UPDATE_EVENT } from '../utils/goalLoopViewConstants'
import type { GoalLoopNavState } from '../utils/goalLoopViewTypes'
import { LiveResourceStore } from '../utils/liveResourceStore'
import { PROCESS_RUN_LIST_LINGER_MS } from '../utils/processViewCacheConstants'

type WsLike = ReturnType<typeof useApi>['ws']

const stores = new WeakMap<WsLike, LiveResourceStore<GoalLoopAnswer>>()

function navStoreFor(ws: WsLike): LiveResourceStore<GoalLoopAnswer> {
  const existing = stores.get(ws)
  if (existing) return existing
  const store = new LiveResourceStore<GoalLoopAnswer>({
    load: readGoalLoop,
    connect: (projectId, live) => {
      const offUpdate = ws.on<GoalLoopAnswer>(GOAL_LOOP_UPDATE_EVENT, (answer) => {
        if (answer?.projectId === projectId) live.patch(() => answer)
      })
      const offReconnect = ws.onReconnect(() => void live.refresh())
      return () => {
        offUpdate()
        offReconnect()
      }
    },
    lingerMs: PROCESS_RUN_LIST_LINGER_MS,
  })
  stores.set(ws, store)
  return store
}

/** What the sidebar's Loop row shows of a project's loop: that it needs the person, or works. */
export function useGoalLoopNavState(projectId: string | undefined): GoalLoopNavState {
  const { token } = useAuth()
  const { ws } = useApi()
  const store = navStoreFor(ws)
  const key = projectId ?? ''

  useEffect(() => {
    if (!token || !key) return
    return store.retain(key)
  }, [store, token, key])

  const snapshot = useSyncExternalStore(
    useCallback((listener: () => void) => store.listen(key, listener), [store, key]),
    () => store.snapshot(key),
    () => store.snapshot(key),
  )
  return goalLoopNavState(snapshot.data)
}
