import { useCallback, useEffect, useRef, useState } from 'react'

import type { GetProcessRunSlotsResponse } from '../api/generated/types.gen'
import { extractErrorMessage } from '../api/errorMessage'
import { readProcessRunSlots } from '../api/workQueueApi'
import { RUN_SLOTS_COPY, RUN_SLOTS_POLL_MS } from '../utils/runSlotsConstants'
import { runSlotsChipView, runSlotsPanelView } from '../utils/runSlots'
import type { RunSlotsChipView, RunSlotsPanelView } from '../utils/runSlotsTypes'

export type UseRunSlots = {
  /** The first read has not settled, and there is no snapshot yet. */
  loading: boolean
  /** Set when the latest read failed. A snapshot from an earlier read may still be set. */
  error?: string
  snapshot?: GetProcessRunSlotsResponse
  chip?: RunSlotsChipView
  panel: RunSlotsPanelView
  /** Read again now. A response that started earlier is ignored. */
  refresh: () => void
}

const NO_REFRESH = () => undefined

/**
 * The scheduler's run slots while a run header is mounted. A response whose
 * read started before a newer one is dropped. A failed read keeps the last
 * snapshot, so a place clears only after a successful read that no longer
 * lists the run. Nothing is stored: a remount reads again.
 */
export function useRunSlots(runId: string | undefined): UseRunSlots {
  const [snapshot, setSnapshot] = useState<GetProcessRunSlotsResponse>()
  const [error, setError] = useState<string>()
  const generation = useRef(0)

  const read = useCallback(() => {
    const at = ++generation.current
    void readProcessRunSlots()
      .then((body) => {
        if (at !== generation.current) return
        setSnapshot(body)
        setError(undefined)
      })
      .catch((err: unknown) => {
        if (at !== generation.current) return
        setError(extractErrorMessage(err, RUN_SLOTS_COPY.readFailed))
      })
  }, [])

  useEffect(() => {
    if (!runId) return
    setSnapshot(undefined)
    setError(undefined)
    const timer = setInterval(() => read(), RUN_SLOTS_POLL_MS)
    read()
    return () => {
      clearInterval(timer)
      generation.current += 1
    }
  }, [runId, read])

  const chip = snapshot && runId ? runSlotsChipView(snapshot, runId) : undefined
  return {
    loading: runId !== undefined && snapshot === undefined && error === undefined,
    ...(error ? { error } : {}),
    ...(snapshot ? { snapshot } : {}),
    ...(chip ? { chip } : {}),
    panel: runSlotsPanelView(snapshot, runId ?? ''),
    refresh: runId ? read : NO_REFRESH,
  }
}
