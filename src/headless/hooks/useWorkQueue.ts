import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  WorkQueue,
  WorkQueueCandidate,
  WorkQueueEntry,
  WorkQueueRead,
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
import { WORK_QUEUE_COPY } from '../utils/workQueueConstants'
import type { WorkQueueSlots, WorkQueueView } from '../utils/workQueueTypes'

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
 */
export function useWorkQueue(
  scope: WorkQueueScope | undefined,
  { onError }: UseWorkQueueOptions = {},
): UseWorkQueue {
  const scopeKey = scope ? JSON.stringify(scope) : undefined
  const scopeRef = useRef(scope)
  scopeRef.current = scope
  const onErrorRef = useRef(onError)
  onErrorRef.current = onError
  const [queue, setQueue] = useState<WorkQueueRead>()
  const [slots, setSlots] = useState<WorkQueueSlots>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>()
  const queueRef = useRef<WorkQueueRead | undefined>(undefined)
  queueRef.current = queue
  const change = useRef(0)

  const reread = useCallback((quiet: boolean) => {
    const current = scopeRef.current
    if (!current) return
    const at = quiet ? change.current : ++change.current
    if (!quiet) setLoading(true)
    void Promise.all([readWorkQueue(current), readRunSlots().catch(() => undefined)])
      .then(([read, readSlots]) => {
        if (at !== change.current) return
        queueRef.current = read
        setQueue(read)
        setSlots(readSlots)
        setError(undefined)
      })
      .catch((err: unknown) => {
        if (!quiet && at === change.current) {
          setError(extractErrorMessage(err, WORK_QUEUE_COPY.loadFailed))
        }
      })
      .finally(() => {
        if (!quiet) setLoading(false)
      })
  }, [])
  const refresh = useCallback(() => reread(false), [reread])

  useEffect(() => {
    setQueue(undefined)
    setSlots(undefined)
    setError(undefined)
    if (scopeKey) refresh()
  }, [scopeKey, refresh])

  const apply = useCallback(
    (
      next: WorkQueueEntry[],
      send: (current: WorkQueueScope) => Promise<WorkQueue>,
      failed: string,
    ) => {
      const current = scopeRef.current
      const before = queueRef.current
      if (!current || !before) return
      const at = ++change.current
      const shown = withWorkQueueEntries(before, next)
      queueRef.current = shown
      setQueue(shown)
      send(current)
        .then((answer) => {
          if (at !== change.current) return
          const taken = withWorkQueueEntries(shown, answer.entries)
          queueRef.current = taken
          setQueue(taken)
          reread(true)
        })
        .catch((err: unknown) => {
          if (at === change.current) {
            queueRef.current = before
            setQueue(before)
          }
          onErrorRef.current?.(extractErrorMessage(err, failed))
        })
    },
    [reread],
  )

  const move = useCallback(
    (entry: WorkQueueEntry, index: number) => {
      const entries = queueRef.current?.entries ?? []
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
      const to = workQueueMoveIndex(queueRef.current?.entries ?? [], entry, by)
      if (to !== undefined) move(entry, to)
    },
    [move],
  )
  const moveUp = useCallback((entry: WorkQueueEntry) => step(entry, -1), [step])
  const moveDown = useCallback((entry: WorkQueueEntry) => step(entry, 1), [step])

  const add = useCallback(
    (entry: WorkQueueEntry, index?: number) => {
      const entries = queueRef.current?.entries ?? []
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
      const entries = queueRef.current?.entries ?? []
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
    () => (queue ? workQueueView(queue, slots ? { slots } : {}) : undefined),
    [queue, slots],
  )
  const candidates = useMemo(() => (queue ? workQueueAddable(queue) : []), [queue])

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
