import { useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import type { ProcessManagerLimits } from 'thefactory-tools/types'

import { useApi } from '../api/ApiContext'
import { PROCESS_MANAGER_LIMITS_COPY } from '../utils/processManagerRaiseConstants'
import type {
  ProcessManagerLimitsState,
  ProcessManagerLimitsTarget,
  ProcessManagerRaise,
} from '../utils/processManagerRaiseTypes'
import { ProcessManagerLimitsStore } from './processManagerLimitsStore'

export type UseRunManagerLimits = {
  /** The limits raised on this page, to show over the run's own. */
  raised: Partial<ProcessManagerLimits>
  /** Raise limits from the Manager chip; absent with no target. */
  raise?: ProcessManagerRaise
}

const NO_RAISED: Partial<ProcessManagerLimits> = {}
const NO_SUBSCRIBE = () => () => undefined
const NO_STATE = (): ProcessManagerLimitsState | undefined => undefined

/**
 * Raise a top-level run's or a group run's own manager limits from its page,
 * shown at once and put back with why when refused. `savesIn` names where
 * Also-for-new-runs keeps them: the run's project, or its group for a group
 * run and its legs. `raisable` says whether the run its manager looks after can
 * still be raised: once one that ended is revived, why a raise was refused
 * before no longer holds and goes.
 */
export function useRunManagerLimits(
  target: ProcessManagerLimitsTarget | undefined,
  savesIn: string | undefined,
  raisable: boolean,
): UseRunManagerLimits {
  const { client } = useApi()
  const decidedVia = useRef(client)
  decidedVia.current = client
  const targetKind = target?.kind
  const targetId = target ? (target.kind === 'run' ? target.runId : target.groupRunId) : undefined
  const store = useMemo(
    () =>
      targetKind && targetId
        ? new ProcessManagerLimitsStore(
            targetKind === 'run'
              ? { kind: 'run', runId: targetId }
              : { kind: 'group-run', groupRunId: targetId },
            () => decidedVia.current,
          )
        : undefined,
    [targetKind, targetId],
  )
  const state = useSyncExternalStore(
    store?.subscribe ?? NO_SUBSCRIBE,
    store?.getState ?? NO_STATE,
    store?.getState ?? NO_STATE,
  )
  useLayoutEffect(() => {
    if (raisable) store?.clearError()
  }, [raisable, store])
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
