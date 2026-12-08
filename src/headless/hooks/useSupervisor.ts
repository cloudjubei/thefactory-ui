import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ProcessRunModel, WorkQueueScope } from 'thefactory-tools/types'
import { sameProcessRunModel } from 'thefactory-tools/utils'

import { extractErrorMessage } from '../api/errorMessage'
import {
  readScopeStops,
  readSupervisor,
  setSupervisorFallback,
  switchSupervisor,
} from '../api/supervisorApi'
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
  /** Switch it on or off at once; the same value again sends nothing. */
  setEnabled: (enabled: boolean) => void
  /** The Overseer's only: set the model a credit stop moves a run to at once, `null` clearing it; the same model again sends nothing. */
  setFallbackModel: (model: ProcessRunModel | null) => void
  toggle: () => void
  refresh: () => void
}

/**
 * The supervisor of a project, a group or the whole Overseer: its switch, what
 * it did, and the stops it hands over with their answers ready; the
 * Overseer's also its fallback model. The switch and the fallback show at
 * once and are taken back when refused. What each scope shows is kept across
 * views: a remount shows it at once, without loading, and reads again behind it.
 */
export function useSupervisor(
  scope: WorkQueueScope | undefined,
  { onError }: UseSupervisorOptions = {},
): UseSupervisor {
  const scopeKey = scope ? supervisorQueueCacheKey(scope) : undefined
  const scopeRef = useRef(scope)
  scopeRef.current = scope
  const scopeKeyRef = useRef(scopeKey)
  scopeKeyRef.current = scopeKey
  const onErrorRef = useRef(onError)
  onErrorRef.current = onError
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
        })
    },
    [update],
  )
  const refresh = useCallback(() => reread(true), [reread])

  useEffect(() => {
    setHeld(undefined)
    setError(undefined)
    if (scopeKey) reread(!supervisorCache.get(scopeKey))
  }, [scopeKey, reread])

  const view = useMemo(
    () => (shown ? supervisorPanelView(shown.record, shown.stops, shown.picks) : undefined),
    [shown],
  )
  const enabledRef = useRef<boolean | undefined>(undefined)
  enabledRef.current = view?.enabled
  const fallbackRef = useRef(view?.fallback)
  fallbackRef.current = view?.fallback

  const setEnabled = useCallback(
    (enabled: boolean) => {
      const current = scopeRef.current
      const key = scopeKeyRef.current
      if (!current || !key) return
      if (enabledRef.current === undefined || enabledRef.current === enabled) return
      const at = ++switching.current
      enabledRef.current = enabled
      update(key, (s) => s && { ...s, picks: { ...s.picks, enabled } })
      switchSupervisor(current, enabled)
        .then((answer) => {
          if (at !== switching.current) return
          update(
            key,
            (s) => s && { ...s, record: answer, picks: { ...s.picks, enabled: undefined } },
          )
        })
        .catch((err: unknown) => {
          if (at === switching.current)
            update(key, (s) => s && { ...s, picks: { ...s.picks, enabled: undefined } })
          onErrorRef.current?.(extractErrorMessage(err, SUPERVISOR_PANEL_COPY.switchFailed))
        })
    },
    [update],
  )

  const setFallbackModel = useCallback(
    (model: ProcessRunModel | null) => {
      const current = fallbackRef.current
      const key = scopeKeyRef.current
      if (!current || !key || sameProcessRunModel(current.model, model ?? undefined)) return
      const at = ++falling.current
      fallbackRef.current = { pick: current.pick, ...(model ? { model } : {}) }
      update(key, (s) => s && { ...s, picks: { ...s.picks, fallback: model } })
      setSupervisorFallback(model)
        .then((answer) => {
          if (at !== falling.current) return
          update(
            key,
            (s) => s && { ...s, record: answer, picks: { ...s.picks, fallback: undefined } },
          )
        })
        .catch((err: unknown) => {
          if (at === falling.current)
            update(key, (s) => s && { ...s, picks: { ...s.picks, fallback: undefined } })
          onErrorRef.current?.(extractErrorMessage(err, SUPERVISOR_PANEL_COPY.fallbackFailed))
        })
    },
    [update],
  )

  const toggle = useCallback(() => {
    if (enabledRef.current !== undefined) setEnabled(!enabledRef.current)
  }, [setEnabled])

  return {
    view,
    loading,
    ...(error ? { error } : {}),
    setEnabled,
    setFallbackModel,
    toggle,
    refresh,
  }
}
