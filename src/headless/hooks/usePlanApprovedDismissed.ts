import { useCallback, useSyncExternalStore } from 'react'

import { PlanApprovedDismissals } from './planApprovedDismissals'

const DISMISSALS = new PlanApprovedDismissals()

/** Whether the person dismissed an approved line, and dismissing it — at once, on every screen showing it. */
export function usePlanApprovedDismissed(key: string): { dismissed: boolean; dismiss: () => void } {
  const dismissed = useSyncExternalStore(
    DISMISSALS.subscribe,
    () => DISMISSALS.isDismissed(key),
    () => DISMISSALS.isDismissed(key),
  )
  const dismiss = useCallback(() => DISMISSALS.dismiss(key), [key])
  return { dismissed, dismiss }
}
