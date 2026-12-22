import { useCallback, useEffect, useState } from 'react'
import type { ProcessResumeChoice, ProcessRun, WorkQueueScope } from 'thefactory-tools/types'

import { useOptionalApi } from '../api/ApiContext'
import { answerScopeStop, readScopeStops } from '../api/supervisorApi'
import { runCauseGroupView } from '../utils/supervisorCauseAsk'
import type {
  RunCauseAnswerScope,
  RunCauseGroupView,
  ScopeStopsRead,
} from '../utils/supervisorCauseAskTypes'

export type UseRunCauseGroup = {
  /** The cause other runs wait on with this one; absent when it waits alone. */
  view: RunCauseGroupView | undefined
  /** Who the next answer goes to: all the runs on the cause, or this one. */
  answerScope: RunCauseAnswerScope
  setAnswerScope: (scope: RunCauseAnswerScope) => void
  /** Give the other runs on the cause the same answer, when it goes to all of them. */
  answerOthers: (choice: ProcessResumeChoice, note?: string) => void
}

function scopeOf(run: Pick<ProcessRun, 'scope'>): WorkQueueScope {
  return run.scope.kind === 'group'
    ? { kind: 'group', groupId: run.scope.groupId }
    : { kind: 'project', projectId: run.scope.projectId }
}

/**
 * The cause a stopped run shares with other runs, read off its scope's stops
 * again whenever the run moves on (`revision`): how many wait on it, the known
 * fault it is filed as, and — when the person sends an answer to all of them —
 * the same answer to each other run's stop. Pass no run to read nothing.
 */
export function useRunCauseGroup(
  run: Pick<ProcessRun, 'id' | 'scope' | 'status'> | undefined,
  revision?: string | number,
): UseRunCauseGroup {
  const api = useOptionalApi()
  const [read, setRead] = useState<ScopeStopsRead | undefined>(undefined)
  const [answerScope, setAnswerScope] = useState<RunCauseAnswerScope>('all')
  const parked = run?.status === 'parked'
  const runId = run?.id
  const scope = run ? scopeOf(run) : undefined
  const scopeKey = scope ? JSON.stringify(scope) : undefined
  useEffect(() => {
    if (!api || !parked || !scopeKey) return undefined
    let live = true
    readScopeStops(JSON.parse(scopeKey) as WorkQueueScope).then(
      (next) => {
        if (live) setRead(next)
      },
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [api, parked, scopeKey, revision])
  const view = parked && runId ? runCauseGroupView(read, runId) : undefined
  const client = api?.client
  const answerOthers = useCallback(
    (choice: ProcessResumeChoice, note?: string) => {
      if (!view || !client || answerScope !== 'all') return
      for (const other of view.others) {
        void answerScopeStop(other.runId, other.parkedAt, choice, client, note).catch(
          () => undefined,
        )
      }
    },
    [view, client, answerScope],
  )
  return { view, answerScope, setAnswerScope, answerOthers }
}
