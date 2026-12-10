import { useEffect, useMemo, useRef } from 'react'
import type { ProcessRun, WorkQueueScope } from 'thefactory-tools/types'

import { supervisorRunFinding } from '../utils/supervisorPanel'
import type { SupervisorFindingView } from '../utils/supervisorPanelTypes'
import { useSupervisor } from './useSupervisor'

/**
 * What was found on a stopped run's own stop — by the supervisor's agent, or
 * read off the plan at its plan gate — as its "Needs you" shows it: read with
 * the stops of the run's checkout project, else of the whole Overseer, and
 * read again each time the run stops anew. Nothing while it is not stopped.
 */
export function useRunSupervisorFinding(
  run: Pick<ProcessRun, 'id' | 'status' | 'park' | 'projectId'> | undefined,
): SupervisorFindingView | undefined {
  const parked = run?.status === 'parked' && run.park !== undefined
  const projectId = parked ? run?.projectId : undefined
  const scopeKey = !parked ? '' : projectId ? `project:${projectId}` : 'overseer'
  const scope = useMemo<WorkQueueScope | undefined>(() => {
    if (!scopeKey) return undefined
    if (scopeKey === 'overseer') return { kind: 'overseer' }
    return { kind: 'project', projectId: scopeKey.slice('project:'.length) }
  }, [scopeKey])
  const { view, refresh } = useSupervisor(scope)
  const parkedAt = run?.park?.parkedAt
  const seen = useRef(parkedAt)
  useEffect(() => {
    if (seen.current === parkedAt) return
    seen.current = parkedAt
    if (parkedAt !== undefined) refresh()
  }, [parkedAt, refresh])
  return run && parked ? supervisorRunFinding(view, run) : undefined
}
