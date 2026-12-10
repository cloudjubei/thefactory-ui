import { useCallback, useSyncExternalStore } from 'react'

import { sendPlanDismissal } from '../api/planDismissalApi'
import type { PlanDismissal } from '../utils/planDismissalTypes'
import { PlanDismissals } from './planDismissals'

const DISMISSALS = new PlanDismissals(sendPlanDismissal)

/**
 * Whether the person dismissed a plan's line, and dismissing it — hidden at
 * once on every screen showing it, kept on its run so it stays dismissed on
 * every device, and shown again when it could not be kept. Nothing to dismiss
 * without a line.
 */
export function usePlanDismissed(view: PlanDismissal | undefined): {
  dismissed: boolean
  dismiss: () => void
} {
  const key = view?.key
  const runId = view?.runId
  const on = view?.on
  const isDismissed = () => key !== undefined && DISMISSALS.isDismissed(key)
  const dismissed = useSyncExternalStore(DISMISSALS.subscribe, isDismissed, isDismissed)
  const dismiss = useCallback(() => {
    if (key !== undefined && runId !== undefined && on !== undefined) {
      void DISMISSALS.dismiss({ key, runId, on })
    }
  }, [key, runId, on])
  return { dismissed, dismiss }
}
