import { useMemo, useSyncExternalStore } from 'react'
import type { ProcessPublishNowState } from '../utils/processDeliveryTypes'
import { ProcessPublishNowStore } from './processPublishNowStore'

export type UseProcessPublishNow = ProcessPublishNowState & {
  /** Publish the run's work as it stands, at the stop it was shown at (`parkedAt`). Resolves `false` when refused. */
  publish: (parkedAt?: number) => Promise<boolean>
}

/** A run's Publish now: its work published as it stands, the run left at its stop. */
export function useProcessPublishNow(runId: string): UseProcessPublishNow {
  const store = useMemo(() => new ProcessPublishNowStore(runId), [runId])
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  return useMemo(() => ({ ...state, publish: store.publish }), [state, store])
}
