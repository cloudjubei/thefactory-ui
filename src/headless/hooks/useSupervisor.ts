import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ProcessRunModel, WorkQueueScope } from 'thefactory-tools/types'
import { sameProcessRunModel } from 'thefactory-tools/utils'

import { extractErrorMessage } from '../api/errorMessage'
import {
  readScopeStops,
  readSupervisor,
  setSupervisorFallback,
  switchSupervisor,
  undoSupervisorAction,
} from '../api/supervisorApi'
import { FULL_AUTO_COPY } from '../utils/fullAutoCardConstants'
import { supervisorPanelView } from '../utils/supervisorPanel'
import { SUPERVISOR_PANEL_COPY } from '../utils/supervisorPanelConstants'
import type { SupervisorPanelView } from '../utils/supervisorPanelTypes'
import type { HeldShown, SupervisorShown } from '../utils/supervisorQueueCacheTypes'
import { supervisorCache, supervisorQueueCacheKey } from './supervisorQueueCache'

export type UseSupervisorOptions = {
  /** Told why a switch or a fallback model was refused, after it was taken back. */
  onError?: (message: string) => void
}

export type UseSupervisor = {
  /** Absent until the supervisor is read, and without a scope. */
  view: SupervisorPanelView | undefined
  loading: boolean
  error?: string
  /** Switch the scope shown on or off at once; the same value again sends nothing, nor does a switch drawn for a scope no longer shown. */
  setEnabled: (enabled: boolean) => void
  /** The Overseer's only: set the model a credit stop moves a run to at once, `null` clearing it; the same model again sends nothing. */
  setFallbackModel: (model: ProcessRunModel | null) => void
  toggle: () => void
  refresh: () => void
  /** Undo an answer full auto gave: shown undone at once, taken back when refused; one already undone, or not full auto's, sends nothing. */
  undo: (actionId: string) => void
}

/**
 * The supervisor of a project, a group or the whole Overseer: its switch, what
 * it did, and the stops it hands over with their answers ready; the
 * Overseer's also its fallback model. The switch and the fallback show at
 * once and are taken back when refused; each goes to the scope of the render
 * it was drawn in, and only while that scope is still the one shown. A read on
 * its way when a change is sent or answered is dropped and read again after,
 * and reads asked for while one is on its way make one more read. What each
 * scope shows is kept across views: a remount shows it at once, without
 * loading, and reads again behind it.
 */
export function useSupervisor(
  scope: WorkQueueScope | undefined,
  { onError }: UseSupervisorOptions = {},
): UseSupervisor {
  const scopeKey = scope ? supervisorQueueCacheKey(scope) : undefined
  const scopeRef = useRef(scope)
  const scopeKeyRef = useRef(scopeKey)
  const onErrorRef = useRef(onError)
  useLayoutEffect(() => {
    scopeRef.current = scope
    scopeKeyRef.current = scopeKey
    onErrorRef.current = onError
  })
  const [held, setHeld] = useState<HeldShown<SupervisorShown>>()
  const shown =
    held && held.key === scopeKey
      ? held.shown
      : scopeKey
        ? supervisorCache.get(scopeKey)
        : undefined
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>()
  const read = useRef(0)
  const reading = useRef<{ key: string; again: boolean } | null>(null)
  const switching = useRef(0)
  const falling = useRef(0)

  const update = useCallback(
    (key: string, next: (before: SupervisorShown | undefined) => SupervisorShown | undefined) => {
      const after = next(supervisorCache.get(key))
      if (!after) return
      supervisorCache.set(key, after)
      if (key === scopeKeyRef.current) setHeld({ key, shown: after })
    },
    [],
  )

  const reread = useCallback(
    (busy: boolean) => {
      const current = scopeRef.current
      const key = scopeKeyRef.current
      if (!current || !key) return
      if (reading.current?.key === key) {
        reading.current.again = true
        return
      }
      const token = { key, again: false }
      reading.current = token
      const at = ++read.current
      if (busy) setLoading(true)
      void Promise.all([readSupervisor(current), readScopeStops(current).catch(() => [])])
        .then(([record, stops]) => {
          if (at !== read.current) return
          update(key, (before) => ({ record, stops, picks: before?.picks ?? {} }))
          setError(undefined)
        })
        .catch((err: unknown) => {
          if (at === read.current)
            setError(extractErrorMessage(err, SUPERVISOR_PANEL_COPY.loadFailed))
        })
        .finally(() => {
          if (busy) setLoading(false)
          if (reading.current !== token) return
          reading.current = null
          if (token.again && key === scopeKeyRef.current) reread(false)
        })
    },
    [update],
  )
  const refresh = useCallback(() => reread(true), [reread])

  const fence = useCallback(() => {
    read.current++
    if (reading.current) reading.current.again = true
  }, [])

  useEffect(() => {
    setHeld(undefined)
    setError(undefined)
    if (scopeKey) reread(!supervisorCache.get(scopeKey))
  }, [scopeKey, reread])

  const view = useMemo(
    () => (shown ? supervisorPanelView(shown.record, shown.stops, shown.picks) : undefined),
    [shown],
  )

  const setEnabled = useCallback(
    (enabled: boolean) => {
      if (!scope || !scopeKey || scopeKey !== scopeKeyRef.current) return
      const latest = supervisorCache.get(scopeKey)
      if (!latest || supervisorPanelView(latest.record, [], latest.picks).enabled === enabled)
        return
      const at = ++switching.current
      fence()
      update(scopeKey, (s) => s && { ...s, picks: { ...s.picks, enabled } })
      switchSupervisor(scope, enabled)
        .then((answer) => {
          if (at !== switching.current) return
          fence()
          update(
            scopeKey,
            (s) => s && { ...s, record: answer, picks: { ...s.picks, enabled: undefined } },
          )
        })
        .catch((err: unknown) => {
          if (at === switching.current) {
            fence()
            update(scopeKey, (s) => s && { ...s, picks: { ...s.picks, enabled: undefined } })
          }
          onErrorRef.current?.(extractErrorMessage(err, SUPERVISOR_PANEL_COPY.switchFailed))
        })
    },
    [scope, scopeKey, update, fence],
  )

  const setFallbackModel = useCallback(
    (model: ProcessRunModel | null) => {
      if (!scopeKey || scopeKey !== scopeKeyRef.current) return
      const latest = supervisorCache.get(scopeKey)
      const current = latest && supervisorPanelView(latest.record, [], latest.picks).fallback
      if (!current || sameProcessRunModel(current.model, model ?? undefined)) return
      const at = ++falling.current
      fence()
      update(scopeKey, (s) => s && { ...s, picks: { ...s.picks, fallback: model } })
      setSupervisorFallback(model)
        .then((answer) => {
          if (at !== falling.current) return
          fence()
          update(
            scopeKey,
            (s) => s && { ...s, record: answer, picks: { ...s.picks, fallback: undefined } },
          )
        })
        .catch((err: unknown) => {
          if (at === falling.current) {
            fence()
            update(scopeKey, (s) => s && { ...s, picks: { ...s.picks, fallback: undefined } })
          }
          onErrorRef.current?.(extractErrorMessage(err, SUPERVISOR_PANEL_COPY.fallbackFailed))
        })
    },
    [scopeKey, update, fence],
  )

  const undo = useCallback(
    (actionId: string) => {
      if (!scope || !scopeKey || scopeKey !== scopeKeyRef.current) return
      const latest = supervisorCache.get(scopeKey)
      const card =
        latest &&
        supervisorPanelView(latest.record, [], latest.picks).fullAuto.find((c) => c.id === actionId)
      if (card?.undo !== 'available') return
      const without = (s: SupervisorShown) => ({
        ...s,
        picks: { ...s.picks, undoing: (s.picks.undoing ?? []).filter((id) => id !== actionId) },
      })
      fence()
      update(
        scopeKey,
        (s) =>
          s && { ...s, picks: { ...s.picks, undoing: [...(s.picks.undoing ?? []), actionId] } },
      )
      undoSupervisorAction(scope, actionId)
        .then((answer) => {
          fence()
          update(scopeKey, (s) => s && without({ ...s, record: answer }))
        })
        .catch((err: unknown) => {
          fence()
          update(scopeKey, (s) => s && without(s))
          onErrorRef.current?.(extractErrorMessage(err, FULL_AUTO_COPY.undoFailed))
        })
    },
    [scope, scopeKey, update, fence],
  )

  const toggle = useCallback(() => {
    const latest = scopeKey ? supervisorCache.get(scopeKey) : undefined
    if (latest) setEnabled(!supervisorPanelView(latest.record, [], latest.picks).enabled)
  }, [scopeKey, setEnabled])

  return {
    view,
    loading,
    ...(error ? { error } : {}),
    setEnabled,
    setFallbackModel,
    toggle,
    refresh,
    undo,
  }
}
