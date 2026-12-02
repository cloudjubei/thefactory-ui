import type { PlanApprovedView } from '../utils/planApprovedTypes'
import { dismissProcessGroupRunPlanApproved, dismissProcessRunPlanApproved } from './generated'

/** Keep the person's dismissal of an approved plan's line on the run it shows for; throws when it is not kept. */
export async function sendPlanApprovedDismissal(
  view: Pick<PlanApprovedView, 'runId' | 'on'>,
): Promise<void> {
  if (view.on === 'group-run') {
    await dismissProcessGroupRunPlanApproved({
      path: { groupRunId: view.runId },
      throwOnError: true,
    })
    return
  }
  await dismissProcessRunPlanApproved({ path: { runId: view.runId }, throwOnError: true })
}
