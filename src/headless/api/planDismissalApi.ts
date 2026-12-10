import type { PlanDismissal } from '../utils/planDismissalTypes'
import { dismissProcessGroupRunPlan, dismissProcessRunPlanApproved } from './generated'

/** Keep the person's dismissal of a plan's line on the run it shows for; throws when it is not kept. */
export async function sendPlanDismissal(view: Pick<PlanDismissal, 'runId' | 'on'>): Promise<void> {
  if (view.on === 'group-run') {
    await dismissProcessGroupRunPlan({
      path: { groupRunId: view.runId },
      throwOnError: true,
    })
    return
  }
  await dismissProcessRunPlanApproved({ path: { runId: view.runId }, throwOnError: true })
}
