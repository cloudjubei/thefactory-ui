import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import type { ProcessManagerAskOnceState } from 'thefactory-tools/types'

import { useOptionalApi } from '../api/ApiContext'
import type { ProcessManagerAskOnceLine } from '../utils/processManagerRaiseTypes'
import { ProcessManagerAskOnceStore } from './processManagerAskOnceStore'

/**
 * Ask the manager once about the stop `runId` waits at — the one shown,
 * `parkedAt`, so a newer stop is never asked about — from its manager line: the line says it is asking from the click, while the run still
 * offers it (`state`), and offers it again with why when the host refuses.
 * Nothing to click outside an app talking to a backend.
 */
export function useRunManagerAskOnce(
  runId: string,
  parkedAt: number,
  state: ProcessManagerAskOnceState | undefined,
): ProcessManagerAskOnceLine {
  const client = useOptionalApi()?.client
  const decidedVia = useRef(client)
  decidedVia.current = client
  const store = useMemo(
    () => new ProcessManagerAskOnceStore(runId, parkedAt, () => decidedVia.current ?? 'web'),
    [runId, parkedAt],
  )
  const local = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  useEffect(() => {
    if (state !== 'offered') store.settle()
  }, [state, store])
  return useMemo(
    () => ({
      state: state === 'offered' && local.asking ? 'asking' : state,
      ...(client ? { ask: () => void store.ask() } : {}),
      error: state === 'offered' ? local.error : null,
    }),
    [state, local, store, client],
  )
}
