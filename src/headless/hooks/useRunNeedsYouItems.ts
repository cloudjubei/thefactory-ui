import { useEffect, useState } from 'react'

import { listProcessRunNeedsYouItems, useAuthToken } from '../api'
import { useOptionalApi } from '../api/ApiContext'
import type { RunNeedsYouItem, RunNeedsYouItemsState } from '../utils/runNeedsYouItemsTypes'
import { RunNeedsYouItemsCache } from './runNeedsYouItemsCache'

const runNeedsYouItemsCache = new RunNeedsYouItemsCache(async (runId) => {
  const { data } = await listProcessRunNeedsYouItems({ path: { runId }, throwOnError: true })
  return data.items as RunNeedsYouItem[]
})

/**
 * A run's final report "Needs you" items, for the chips that point at them —
 * read once per run however many chips mount, and again whenever the run changes.
 * Without a run, or outside the API's providers, nothing is read.
 */
export function useRunNeedsYouItems(runId: string | undefined): RunNeedsYouItemsState {
  const token = useAuthToken()
  const ws = useOptionalApi()?.ws
  const [state, setState] = useState<RunNeedsYouItemsState>(
    () => (runId ? runNeedsYouItemsCache.peek(runId) : undefined) ?? { status: 'loading' },
  )
  useEffect(() => {
    if (!token || !ws || !runId) return
    let live = true
    const read = () =>
      void runNeedsYouItemsCache.get(runId).then((result) => {
        if (live) setState(result)
      })
    setState(runNeedsYouItemsCache.peek(runId) ?? { status: 'loading' })
    read()
    const off = ws.on('process:run-update', (data: unknown) => {
      if ((data as { runId?: string } | undefined)?.runId !== runId) return
      runNeedsYouItemsCache.forget(runId)
      read()
    })
    return () => {
      live = false
      off()
    }
  }, [token, ws, runId])
  return state
}
