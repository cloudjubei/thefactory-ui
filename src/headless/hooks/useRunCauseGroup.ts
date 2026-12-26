import { useCallback, useEffect, useState } from 'react'
import type { ProcessResumeChoice, ProcessRun, WorkQueueScope } from 'thefactory-tools/types'

import { useOptionalApi } from '../api/ApiContext'
import { answerScopeStop, readScopeStops } from '../api/supervisorApi'
import { causeMissWhy } from '../utils/causeAnswer'
import type { CauseMissedRun } from '../utils/causeAnswerTypes'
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
  /** The other runs the last answer missed, each until it is closed. */
  missed: readonly CauseMissedRun[]
  /** Close what is said of one of them. */
  closeMissed: (runId: string) => void
}

const NONE: readonly CauseMissedRun[] = []

function scopeOf(run: Pick<ProcessRun, 'scope'>): WorkQueueScope {
  return run.scope.kind === 'group'
    ? { kind: 'group', groupId: run.scope.groupId }
    : { kind: 'project', projectId: run.scope.projectId }
}

/**
 * The cause a stopped run shares with other runs, read off its scope's stops
 * again whenever the run moves on (`revision`): how many wait on it, the known
 * fault it is filed as, and — when the person sends an answer to all of them —
 * the same answer to each other run's stop, and which of them did not take it:
 * its stop was no longer there, or the answer did not go through. Which run
 * missed it stays with the page it was given on (`pageRunId`), whichever run's
 * cause the page reads next. Pass no run to read nothing.
 */
export function useRunCauseGroup(
  run: Pick<ProcessRun, 'id' | 'scope' | 'status'> | undefined,
  pageRunId: string | undefined,
  revision?: string | number,
): UseRunCauseGroup {
  const api = useOptionalApi()
  const [read, setRead] = useState<ScopeStopsRead | undefined>(undefined)
  const [answerScope, setAnswerScope] = useState<RunCauseAnswerScope>('all')
  const [missed, setMissed] = useState<{ of?: string | undefined; runs: CauseMissedRun[] }>({
    runs: [],
  })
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
      setMissed({ of: pageRunId, runs: [] })
      for (const { runId: id, parkedAt, title, scope: at } of view.others) {
        answerScopeStop(id, parkedAt, choice, client, note).catch((err: unknown) => {
          const miss: CauseMissedRun = { runId: id, title, scope: at, why: causeMissWhy(err) }
          setMissed((now) => (now.of === pageRunId ? { ...now, runs: [...now.runs, miss] } : now))
        })
      }
    },
    [view, client, answerScope, pageRunId],
  )
  const closeMissed = useCallback(
    (id: string) =>
      setMissed((now) => ({ ...now, runs: now.runs.filter((run) => run.runId !== id) })),
    [],
  )
  return {
    view,
    answerScope,
    setAnswerScope,
    answerOthers,
    missed: missed.of === pageRunId ? missed.runs : NONE,
    closeMissed,
  }
}
