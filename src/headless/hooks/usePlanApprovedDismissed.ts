import { useCallback, useSyncExternalStore } from 'react'

import { sendPlanApprovedDismissal } from '../api/planApprovedApi'
import type { PlanApprovedDismissal } from '../utils/planApprovedTypes'
import { PlanApprovedDismissals } from './planApprovedDismissals'

const DISMISSALS = new PlanApprovedDismissals(sendPlanApprovedDismissal)

/**
 * Whether the person dismissed an approved line, and dismissing it — hidden at
 * once on every screen showing it, kept on its run so it stays dismissed on
 * every device, and shown again when it could not be kept.
 */
export function usePlanApprovedDismissed(view: PlanApprovedDismissal): {
  dismissed: boolean
  dismiss: () => void
} {
  const { key, runId, on } = view
  const dismissed = useSyncExternalStore(
    DISMISSALS.subscribe,
    () => DISMISSALS.isDismissed(key),
    () => DISMISSALS.isDismissed(key),
  )
  const dismiss = useCallback(() => void DISMISSALS.dismiss({ key, runId, on }), [key, runId, on])
  return { dismissed, dismiss }
}
