import { usePlanApprovedDismissed, type PlanApprovedView } from '../../../headless'
import PlanApprovedLine from './PlanApprovedLine'

export type PlanApprovedProps = {
  view: PlanApprovedView
  onOpenRun?: () => void
}

/**
 * The approved line until the person dismisses it: gone at once, on every
 * screen showing it, and kept on its run so it stays gone on every device;
 * it comes back when that could not be kept. Native peer: `native/compound/process/PlanApproved`.
 */
export default function PlanApproved({ view, onOpenRun }: PlanApprovedProps) {
  const { dismissed, dismiss } = usePlanApprovedDismissed(view)
  if (dismissed) return null
  return <PlanApprovedLine view={view} {...(onOpenRun ? { onOpenRun } : {})} onDismiss={dismiss} />
}
