import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ProcessRun, WorkScope } from 'thefactory-tools/types'

import { runFullAutoCards, runFullAutoScope } from '../utils/fullAutoCard'
import type { FullAutoCardView } from '../utils/fullAutoCardTypes'
import { useSupervisor } from './useSupervisor'

export type UseRunFullAuto = {
  /** What full auto answered and handed over on this run, newest first. */
  cards: FullAutoCardView[]
  /** Undo one of its answers: shown undone at once, taken back when refused. */
  undo: (actionId: string) => void
  /** Why the last undo was refused, until the next one. */
  error?: string
}

/**
 * What full auto did on a top-level run launched on full auto, read off its
 * own project's or group's supervisor record, and read again each time the
 * run stops anew or moves on, with why an undo was refused. Nothing for any
 * other run.
 */
export function useRunFullAuto(
  run:
    | (Pick<ProcessRun, 'id' | 'scope' | 'status'> &
        Partial<Pick<ProcessRun, 'input' | 'parentRunId' | 'park'>>)
    | undefined,
): UseRunFullAuto | undefined {
  const scoped = runFullAutoScope(run)
  const kind = scoped?.kind
  const id = !scoped ? '' : scoped.kind === 'project' ? scoped.projectId : scoped.groupId
  const scope = useMemo<WorkScope | undefined>(() => {
    if (!id) return undefined
    return kind === 'project' ? { kind, projectId: id } : { kind: 'group', groupId: id }
  }, [kind, id])
  const [error, setError] = useState<string>()
  const { view, refresh, undo: undoAction } = useSupervisor(scope, { onError: setError })
  const undo = useCallback(
    (actionId: string) => {
      setError(undefined)
      undoAction(actionId)
    },
    [undoAction],
  )
  const moved = `${run?.status ?? ''}:${run?.park?.parkedAt ?? ''}`
  const seen = useRef(moved)
  useEffect(() => {
    if (seen.current === moved) return
    seen.current = moved
    if (scope) refresh()
  }, [moved, scope, refresh])
  const runId = run?.id
  const cards = useMemo(
    () => (view && runId ? runFullAutoCards(view.fullAuto, runId) : []),
    [view, runId],
  )
  return scope && runId ? { cards, undo, ...(error ? { error } : {}) } : undefined
}
