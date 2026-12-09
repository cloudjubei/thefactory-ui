import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type {
  WorkQueue,
  WorkQueueCandidate,
  WorkQueueEntry,
  WorkQueueScope,
} from 'thefactory-tools/types'
import {
  withQueueEntryAdded,
  withQueueEntryMoved,
  withQueueEntryRemoved,
  workQueueEntryKey,
} from 'thefactory-tools/utils'

import { extractErrorMessage } from '../api/errorMessage'
import {
  addToWorkQueue,
  moveInWorkQueue,
  readRunSlots,
  readWorkQueue,
  removeFromWorkQueue,
} from '../api/workQueueApi'
import {
  withWorkQueueEntries,
  workQueueAddable,
  workQueueMoveIndex,
  workQueueView,
} from '../utils/workQueue'
import type { HeldShown, WorkQueueShown } from '../utils/supervisorQueueCacheTypes'
import { WORK_QUEUE_COPY } from '../utils/workQueueConstants'
import type { WorkQueueView } from '../utils/workQueueTypes'
import { supervisorQueueCacheKey, workQueueCache } from './supervisorQueueCache'

export type UseWorkQueueOptions = {
  /** Told why a change was refused, after it was taken back. */
  onError?: (message: string) => void
}

export type UseWorkQueue = {
  /** Absent until the queue is read, and without a scope. */
  view: WorkQueueView | undefined
  /** The unfinished work in the scope the person may add, less what is queued; empty until read. */
  candidates: readonly WorkQueueCandidate[]
  loading: boolean
  error?: string
  moveUp: (entry: WorkQueueEntry) => void
  moveDown: (entry: WorkQueueEntry) => void
  move: (entry: WorkQueueEntry, index: number) => void
  /** Queue it at `index`, last when absent; work already queued is left as it is. */
  add: (entry: WorkQueueEntry, index?: number) => void
  remove: (entry: WorkQueueEntry) => void
  refresh: () => void
}

/**
 * The ordered queue of a project, a group or the whole Overseer, with each
 * entry's state and title and the work it may add, as the queue's route reads
 * them, and the run cap in use. Every change shows at once, goes to the
 * queue's route, and is taken back when refused; once it is taken, the queue
 * is read again for the states. A change that changes nothing sends nothing.
 * What each scope shows is kept across views: a remount shows it at once,
 * without loading, and reads again behind it.
 */
export function useWorkQueue(
  scope: WorkQueueScope | undefined,
  { onError }: UseWorkQueueOptions = {},
): UseWorkQueue {
  const scopeKey = scope ? supervisorQueueCacheKey(scope) : undefined
  const scopeRef = useRef(scope)
  const scopeKeyRef = useRef(scopeKey)
  const onErrorRef = useRef(onError)
  const [held, setHeld] = useState<HeldShown<WorkQueueShown>>()
  const shown =
    held && held.key === scopeKey ? held.shown : scopeKey ? workQueueCache.get(scopeKey) : undefined
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>()
  const shownRef = useRef(shown)
  useLayoutEffect(() => {
    scopeRef.current = scope
    scopeKeyRef.current = scopeKey
    onErrorRef.current = onError
    shownRef.current = shown
  })
  const change = useRef(0)

  const show = useCallback((key: string, next: WorkQueueShown) => {
    workQueueCache.set(key, next)
    if (key !== scopeKeyRef.current) return
    shownRef.current = next
    setHeld({ key, shown: next })
  }, [])

  const reread = useCallback(
    (quiet: boolean, busy = !quiet) => {
      const current = scopeRef.current
      const key = scopeKeyRef.current
      if (!current || !key) return
      const at = quiet ? change.current : ++change.current
      if (busy) setLoading(true)
      void Promise.all([readWorkQueue(current), readRunSlots().catch(() => undefined)])
        .then(([read, readSlots]) => {
          if (at !== change.current) return
          show(key, { queue: read, ...(readSlots ? { slots: readSlots } : {}) })
          setError(undefined)
        })
        .catch((err: unknown) => {
          if (!quiet && at === change.current) {
            setError(extractErrorMessage(err, WORK_QUEUE_COPY.loadFailed))
          }
        })
        .finally(() => {
          if (busy) setLoading(false)
        })
    },
    [show],
  )
  const refresh = useCallback(() => reread(false), [reread])

  useEffect(() => {
    setHeld(undefined)
    setError(undefined)
    if (scopeKey) reread(false, !workQueueCache.get(scopeKey))
  }, [scopeKey, reread])

  const apply = useCallback(
    (
      next: WorkQueueEntry[],
      send: (current: WorkQueueScope) => Promise<WorkQueue>,
      failed: string,
    ) => {
      const current = scopeRef.current
      const key = scopeKeyRef.current
      const before = shownRef.current
      if (!current || !key || !before) return
      const at = ++change.current
      const optimistic = { ...before, queue: withWorkQueueEntries(before.queue, next) }
      show(key, optimistic)
      send(current)
        .then((answer) => {
          if (at !== change.current) return
          show(key, {
            ...optimistic,
            queue: withWorkQueueEntries(optimistic.queue, answer.entries),
          })
          reread(true)
        })
        .catch((err: unknown) => {
          if (at === change.current) show(key, before)
          onErrorRef.current?.(extractErrorMessage(err, failed))
        })
    },
    [show, reread],
  )

  const move = useCallback(
    (entry: WorkQueueEntry, index: number) => {
      const entries = shownRef.current?.queue.entries ?? []
      const from = entries.findIndex((e) => workQueueEntryKey(e) === workQueueEntryKey(entry))
      if (from === -1 || from === index) return
      apply(
        withQueueEntryMoved(entries, entry, index),
        (current) => moveInWorkQueue(current, entry, index),
        WORK_QUEUE_COPY.moveFailed,
      )
    },
    [apply],
  )

  const step = useCallback(
    (entry: WorkQueueEntry, by: 1 | -1) => {
      const to = workQueueMoveIndex(shownRef.current?.queue.entries ?? [], entry, by)
      if (to !== undefined) move(entry, to)
    },
    [move],
  )
  const moveUp = useCallback((entry: WorkQueueEntry) => step(entry, -1), [step])
  const moveDown = useCallback((entry: WorkQueueEntry) => step(entry, 1), [step])

  const add = useCallback(
    (entry: WorkQueueEntry, index?: number) => {
      const entries = shownRef.current?.queue.entries ?? []
      if (entries.some((e) => workQueueEntryKey(e) === workQueueEntryKey(entry))) return
      apply(
        withQueueEntryAdded(entries, entry, index),
        (current) => addToWorkQueue(current, entry, index),
        WORK_QUEUE_COPY.addFailed,
      )
    },
    [apply],
  )

  const remove = useCallback(
    (entry: WorkQueueEntry) => {
      const entries = shownRef.current?.queue.entries ?? []
      if (!entries.some((e) => workQueueEntryKey(e) === workQueueEntryKey(entry))) return
      apply(
        withQueueEntryRemoved(entries, entry),
        (current) => removeFromWorkQueue(current, entry),
        WORK_QUEUE_COPY.removeFailed,
      )
    },
    [apply],
  )

  const view = useMemo(
    () =>
      shown ? workQueueView(shown.queue, shown.slots ? { slots: shown.slots } : {}) : undefined,
    [shown],
  )
  const candidates = useMemo(() => (shown ? workQueueAddable(shown.queue) : []), [shown])

  return {
    view,
    candidates,
    loading,
    ...(error ? { error } : {}),
    moveUp,
    moveDown,
    move,
    add,
    remove,
    refresh,
  }
}
