import { usePlanDismissed, type PlanApprovedView } from '../../../headless'
import PlanApprovedLine from './PlanApprovedLine'

export type PlanApprovedProps = {
  view: PlanApprovedView
  onOpenRun?: () => void
}

/** Native peer of the web `PlanApproved`. */
export default function PlanApproved({ view, onOpenRun }: PlanApprovedProps) {
  const { dismissed, dismiss } = usePlanDismissed(view)
  if (dismissed) return null
  return <PlanApprovedLine view={view} {...(onOpenRun ? { onOpenRun } : {})} onDismiss={dismiss} />
}
