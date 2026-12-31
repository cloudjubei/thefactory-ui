import { useCallback, useEffect, useSyncExternalStore } from 'react'
import type { GoalLoopAnswer, ProcessRun } from 'thefactory-tools/types'
import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { readGoalLoop } from '../api/goalLoopApi'
import { goalRoundPauseLine } from '../utils/goalLoopPaused'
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

function useGoalLoopAnswer(projectId: string | undefined): GoalLoopAnswer | undefined {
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
  return snapshot.data
}

/** What the sidebar's Loop row shows of a project's loop: that it needs the person, works or waits, and what it does in one line. */
export function useGoalLoopNavState(projectId: string | undefined): GoalLoopNavState {
  return goalLoopNavState(useGoalLoopAnswer(projectId), Date.now())
}

/** What the round's loop says it does, for the row of the run at work on it; absent for every other run. */
export function useGoalRoundLine(
  run: Pick<ProcessRun, 'id' | 'projectId' | 'status' | 'goalRound'>,
): string | undefined {
  const isAtWork = run.goalRound !== undefined && run.status === 'running'
  const loop = useGoalLoopNavState(isAtWork ? run.projectId : undefined)
  return loop?.runId === run.id ? loop.line : undefined
}

/** That the round of a run stands still, and when it goes on: its run is recorded as over meanwhile. Absent for every other run. */
export function useGoalRoundPause(
  run: Pick<ProcessRun, 'id' | 'projectId' | 'status' | 'goalRound'> | undefined,
): string | undefined {
  const isOver = run?.status === 'cancelled' || run?.status === 'failed'
  const round = run?.goalRound && isOver ? run : undefined
  const answer = useGoalLoopAnswer(round?.projectId)
  return round && goalRoundPauseLine(answer, round.id)
}
