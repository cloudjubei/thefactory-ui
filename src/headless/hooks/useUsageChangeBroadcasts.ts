import { useEffect } from 'react'

import { useApi } from '../api'
import { announceUsageChange } from './usageChangesStore'

/**
 * Tells Usage to read again on each of these broadcasts: a credential written
 * on another device or by an agent may have changed a plan, and no usage
 * broadcast follows it. `events` must keep its identity across renders.
 */
export function useUsageChangeBroadcasts(events: readonly string[]): void {
  const { ws } = useApi()
  useEffect(() => {
    const offs = events.map((event) => ws.on(event, () => announceUsageChange()))
    return () => {
      for (const off of offs) off()
    }
  }, [ws, events])
}
