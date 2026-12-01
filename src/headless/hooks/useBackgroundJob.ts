import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useOptionalApi } from '../api/ApiContext'
import { useAuthToken } from '../api/AuthContext'
import { backgroundJobOfToolRow, backgroundJobRowView } from '../utils/backgroundJobRow'
import {
  BACKGROUND_JOB_TICK_MS,
  BACKGROUND_JOB_UNKNOWN_ENTRY,
} from '../utils/backgroundJobRowConstants'
import type { BackgroundJobEntry, BackgroundJobRowView } from '../utils/backgroundJobRowTypes'
import { BackgroundJobsStore } from './backgroundJobsStore'

type WsLike = NonNullable<ReturnType<typeof useOptionalApi>>['ws']

const stores = new WeakMap<WsLike, BackgroundJobsStore>()

function storeFor(ws: WsLike): BackgroundJobsStore {
  const existing = stores.get(ws)
  if (existing) return existing
  const store = new BackgroundJobsStore(ws)
  stores.set(ws, store)
  return store
}

const NO_JOB = ''

const listenToNothing = () => () => {}

export type UseBackgroundJob = {
  entry: BackgroundJobEntry
  /** Cancel the job for the person, with their reason: shown at once, sent once, rolled back with why. */
  cancel: (reason: string) => void
}

/**
 * A background job read live while it runs, and the person's cancel of it.
 * Where no API is above (a static render), nothing is known of it.
 */
export function useBackgroundJob(jobId: string | undefined): UseBackgroundJob {
  const api = useOptionalApi()
  const token = useAuthToken()
  const store = api ? storeFor(api.ws) : undefined
  const id = jobId ?? NO_JOB
  const live = store !== undefined && id !== NO_JOB

  useEffect(() => {
    if (!store || !token || id === NO_JOB) return
    return store.retain(id)
  }, [store, token, id])

  const read = useCallback(
    () => (live ? store.snapshot(id) : BACKGROUND_JOB_UNKNOWN_ENTRY),
    [live, store, id],
  )
  const entry = useSyncExternalStore(live ? store.listen : listenToNothing, read, read)
  const cancel = useCallback(
    (reason: string) => {
      if (live) void store.cancel(id, reason)
    },
    [live, store, id],
  )
  return useMemo(() => ({ entry, cancel }), [entry, cancel])
}

export type UseBackgroundJobRow = {
  /** What the row says of its job; `undefined` on a row that is about none, or while it is unknown. */
  view: BackgroundJobRowView | undefined
  cancel: (reason: string) => void
}

/**
 * The job a tool row is about — the one its call carries on as, or the one a
 * `jobWait` / `jobStatus` row names — as the row draws it, counting down to
 * when the guard ends it while it runs.
 */
export function useBackgroundJobRow(row: {
  name: string
  args?: unknown
  result?: unknown
}): UseBackgroundJobRow {
  const { name, args, result } = row
  const about = useMemo(() => backgroundJobOfToolRow({ name, args, result }), [name, args, result])
  const { entry, cancel } = useBackgroundJob(about?.jobId)
  const running = entry.job?.status === 'running' && entry.job.endsBySec !== undefined
  const [nowMs, setNowMs] = useState(() => Date.now())
  useEffect(() => {
    if (!running) return
    setNowMs(Date.now())
    const timer = setInterval(() => setNowMs(Date.now()), BACKGROUND_JOB_TICK_MS)
    return () => clearInterval(timer)
  }, [running, entry])
  const view = useMemo(
    () =>
      about
        ? backgroundJobRowView({
            jobId: about.jobId,
            entry,
            ...(about.reported ? { reported: about.reported } : {}),
            nowMs,
          })
        : undefined,
    [about, entry, nowMs],
  )
  return useMemo(() => ({ view, cancel }), [view, cancel])
}
