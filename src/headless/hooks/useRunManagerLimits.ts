import { useMemo, useRef, useSyncExternalStore } from 'react'
import type { ProcessManagerLimits } from 'thefactory-tools/types'

import { useApi } from '../api/ApiContext'
import { PROCESS_MANAGER_LIMITS_COPY } from '../utils/processManagerRaiseConstants'
import type {
  ProcessManagerLimitsState,
  ProcessManagerRaise,
} from '../utils/processManagerRaiseTypes'
import { ProcessManagerLimitsStore } from './processManagerLimitsStore'

export type UseRunManagerLimits = {
  /** The limits raised on this page, to show over the run's own. */
  raised: Partial<ProcessManagerLimits>
  /** Raise limits from the Manager chip; absent with no run. */
  raise?: ProcessManagerRaise
}

const NO_RAISED: Partial<ProcessManagerLimits> = {}
const NO_SUBSCRIBE = () => () => undefined
const NO_STATE = (): ProcessManagerLimitsState | undefined => undefined

/**
 * Raise a top-level run's manager limits from its page, shown at once and put
 * back with why when refused. `savesIn` names where Also-for-new-runs keeps
 * them: the run's project, or its group for a group run's leg.
 */
export function useRunManagerLimits(
  runId: string | undefined,
  savesIn: string | undefined,
): UseRunManagerLimits {
  const { client } = useApi()
  const decidedVia = useRef(client)
  decidedVia.current = client
  const store = useMemo(
    () => (runId ? new ProcessManagerLimitsStore(runId, () => decidedVia.current) : undefined),
    [runId],
  )
  const state = useSyncExternalStore(
    store?.subscribe ?? NO_SUBSCRIBE,
    store?.getState ?? NO_STATE,
    store?.getState ?? NO_STATE,
  )
  return useMemo(
    () => ({
      raised: state?.raised ?? NO_RAISED,
      ...(store && state
        ? {
            raise: {
              apply: store.apply,
              applying: state.applying,
              error: state.error,
              ...(savesIn ? { alsoFor: PROCESS_MANAGER_LIMITS_COPY.alsoFor(savesIn) } : {}),
            },
          }
        : {}),
    }),
    [state, store, savesIn],
  )
}
