import { useEffect, useMemo, useSyncExternalStore } from 'react'
import type { ProcessRun } from 'thefactory-tools/types'

import { useOptionalApi } from '../api/ApiContext'
import { useProjectsOptional } from '../contexts/ProjectsContext'
import { processRunAcceptRequest } from '../utils/processRunAcceptRequest'
import type { ProcessRunNeedLookup } from '../utils/processRunAttentionTypes'
import {
  featureRequestsSnapshot,
  requestById,
  subscribeFeatureRequests,
} from './featureRequestsStore'
import { holdFeatureRequests } from './useCrossProjectRequests'

/**
 * What a run's line in a list reads beyond the run: the request its stop waits
 * on a person to accept, from the shared request feed — held only while it
 * waits on one — with the requests whose work was handed on to it, and each
 * project's title.
 */
export function useProcessRunNeedLookup(
  run: Pick<ProcessRun, 'id' | 'status' | 'park' | 'manager'>,
): ProcessRunNeedLookup {
  const ws = useOptionalApi()?.ws
  const projects = useProjectsOptional()?.allProjects
  const watching = processRunAcceptRequest(run) !== undefined
  useEffect(() => (ws && watching ? holdFeatureRequests(ws) : undefined), [ws, watching])
  const snapshot = useSyncExternalStore(
    subscribeFeatureRequests,
    featureRequestsSnapshot,
    featureRequestsSnapshot,
  )
  return useMemo(
    () => ({
      request: (requestId: string) => requestById(snapshot, requestId),
      projectTitle: (projectId: string) => projects?.find((p) => p.id === projectId)?.title,
    }),
    [snapshot, projects],
  )
}
