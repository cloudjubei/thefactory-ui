import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { WorkQueueScope } from 'thefactory-tools/types'

import {
  supervisorDrawerOnQueue,
  supervisorDrawerShown,
  supervisorDrawerToggled,
} from '../utils/supervisorDrawer'
import { SUPERVISOR_DRAWER_CLOSED } from '../utils/supervisorDrawerConstants'
import type {
  ScopedSupervisorDrawer,
  SupervisorDrawerState,
  UseSupervisorDrawer,
} from '../utils/supervisorDrawerTypes'
import { supervisorQueueCacheKey } from './supervisorQueueCache'

/**
 * A page's supervisor drawer, held for the scope it was opened for. It closes
 * in the very render its scope changes, and stays closed when the person comes
 * back, so a click in it never acts on another project or group.
 */
export function useSupervisorDrawer(scope: WorkQueueScope | undefined): UseSupervisorDrawer {
  const scopeKey = scope ? supervisorQueueCacheKey(scope) : undefined
  const scopeKeyRef = useRef(scopeKey)
  useLayoutEffect(() => {
    scopeKeyRef.current = scopeKey
  })
  const [held, setHeld] = useState<ScopedSupervisorDrawer>({ state: SUPERVISOR_DRAWER_CLOSED })
  if (held.state.open && held.scopeKey !== scopeKey) {
    setHeld({ state: SUPERVISOR_DRAWER_CLOSED })
  }

  const change = useCallback((next: (shown: SupervisorDrawerState) => SupervisorDrawerState) => {
    const key = scopeKeyRef.current
    setHeld((prev) => ({
      ...(key === undefined ? {} : { scopeKey: key }),
      state: next(supervisorDrawerShown(prev, key)),
    }))
  }, [])
  const toggle = useCallback(() => change(supervisorDrawerToggled), [change])
  const openQueue = useCallback(
    (entryKey: string) => change(() => supervisorDrawerOnQueue(entryKey)),
    [change],
  )
  const close = useCallback(() => change(() => SUPERVISOR_DRAWER_CLOSED), [change])

  return { state: supervisorDrawerShown(held, scopeKey), toggle, openQueue, close }
}
