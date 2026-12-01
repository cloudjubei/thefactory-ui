import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'
import { listDeployments } from '../api/deploymentsApi'
import { useApi } from '../api/ApiContext'
import { useAuth } from '../api/AuthContext'
import { deploymentNeedsYouCount, upsertDeploymentRun } from '../utils/deployment'
import { DEPLOYMENT_RUN_UPDATE_EVENT } from '../utils/deploymentConstants'
import type { DeploymentRunRecord } from '../utils/deploymentTypes'
import { LiveResourceStore } from '../utils/liveResourceStore'
import { PROCESS_RUN_LIST_LINGER_MS } from '../utils/processViewCacheConstants'

type WsLike = ReturnType<typeof useApi>['ws']
type RunsById = Readonly<Record<string, DeploymentRunRecord>>

const stores = new WeakMap<WsLike, LiveResourceStore<RunsById>>()

const projectIdsOf = (key: string): string[] => (key ? key.split('\n') : [])

function needsYouStoreFor(ws: WsLike): LiveResourceStore<RunsById> {
  const existing = stores.get(ws)
  if (existing) return existing
  const store = new LiveResourceStore<RunsById>({
    load: async (key) => {
      const lists = await Promise.all(projectIdsOf(key).map((id) => listDeployments(id)))
      return Object.fromEntries(lists.flat().map((run) => [run.id, run]))
    },
    connect: (key, live) => {
      const ids = projectIdsOf(key)
      const offRun = ws.on<{ run: DeploymentRunRecord }>(DEPLOYMENT_RUN_UPDATE_EVENT, (data) => {
        if (data?.run && ids.includes(data.run.projectId)) {
          live.patch((prev) => upsertDeploymentRun(prev ?? {}, data.run))
        }
      })
      const offReconnect = ws.onReconnect(() => void live.refresh())
      return () => {
        offRun()
        offReconnect()
      }
    },
    lingerMs: PROCESS_RUN_LIST_LINGER_MS,
  })
  stores.set(ws, store)
  return store
}

/**
 * How many of the given projects' deployments wait on the person — a
 * confirmation, or a failed step — for the Deployment row's count in the
 * sidebar. Every row of one scope shares one read and one live subscription.
 */
export function useDeploymentNeedsYouCount(projectIds: readonly string[]): number {
  const { token } = useAuth()
  const { ws } = useApi()
  const store = needsYouStoreFor(ws)
  const key = projectIds.join('\n')

  useEffect(() => {
    if (!token || !key) return
    return store.retain(key)
  }, [store, token, key])

  const snapshot = useSyncExternalStore(
    useCallback((listener: () => void) => store.listen(key, listener), [store, key]),
    () => store.snapshot(key),
    () => store.snapshot(key),
  )
  return useMemo(() => deploymentNeedsYouCount(Object.values(snapshot.data ?? {})), [snapshot.data])
}
