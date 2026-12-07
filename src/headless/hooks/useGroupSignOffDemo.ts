import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'

import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { groupSignOffDemoScreen } from '../utils/groupSignOffDemo'
import { GROUP_SIGN_OFF_EVENT } from '../utils/groupSignOffConstants'
import type {
  GroupSignOffDemoRepo,
  GroupSignOffDemoScreen,
  GroupSignOffDemoState,
} from '../utils/groupSignOffDemoTypes'
import { GroupSignOffDemoStore } from './groupSignOffDemoStore'

export type UseGroupSignOffDemo = {
  /** What the card shows; undefined while it shows nothing. */
  screen: GroupSignOffDemoScreen | undefined
  acting: GroupSignOffDemoState['acting']
  error: string | null
  setNote: (note: string) => void
  toggleRepo: (legId: string) => void
  startChange: () => void
  cancelChange: () => void
  build: () => Promise<boolean>
  rebuild: () => Promise<boolean>
  stop: () => Promise<boolean>
  remove: () => Promise<boolean>
}

/**
 * A group run's demo for the recording, read again on every update of the
 * group run. `repos` are the sign-off's repos with a run, what the ask offers:
 * pass them memoized.
 */
export function useGroupSignOffDemo(
  groupRunId: string,
  repos: readonly GroupSignOffDemoRepo[],
): UseGroupSignOffDemo {
  const { token } = useAuth()
  const { ws, client } = useApi()
  const decidedVia = useRef(client)
  decidedVia.current = client
  const store = useMemo(
    () => new GroupSignOffDemoStore(groupRunId, () => decidedVia.current),
    [groupRunId],
  )
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)

  useEffect(() => {
    store.setRepos(repos)
  }, [store, repos])

  useEffect(() => {
    if (!token) return
    void store.refresh()
    const offUpdate = ws.on(GROUP_SIGN_OFF_EVENT, (data: unknown) => {
      if ((data as { groupRunId?: string })?.groupRunId === groupRunId) void store.refresh()
    })
    const offReconnect = ws.onReconnect(() => void store.refresh())
    return () => {
      offUpdate()
      offReconnect()
    }
  }, [ws, token, groupRunId, store])

  return useMemo(
    () => ({
      screen: groupSignOffDemoScreen(state, repos),
      acting: state.acting,
      error: state.error,
      setNote: store.setNote,
      toggleRepo: store.toggleRepo,
      startChange: store.startChange,
      cancelChange: store.cancelChange,
      build: store.build,
      rebuild: store.rebuild,
      stop: store.stop,
      remove: store.remove,
    }),
    [state, store, repos],
  )
}
