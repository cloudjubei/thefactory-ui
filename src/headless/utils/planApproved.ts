import type { ProcessDecidedBy, ProcessRun, ProcessRunStatus } from 'thefactory-tools/types'
import { storyPlanApprovalOf, storyPlannedByOf } from 'thefactory-tools/utils'

import type { GroupPlanView } from './groupPlanGateTypes'
import { PLAN_APPROVED_LINE } from './planApprovedConstants'
import type { PlanApprovedView } from './planApprovedTypes'
import { processAcceptedByWord } from './processAcceptedUnchecked'
import { PROCESS_ACCEPTED_BY } from './processAcceptedUncheckedConstants'
import { formatFriendlyTimestamp } from './time'

const ENDED: readonly ProcessRunStatus[] = ['succeeded', 'failed', 'cancelled']

const friendly = (at: number): string => formatFriendlyTimestamp(new Date(at).toISOString())

/** Who approved a plan and when, in words — what was not recorded left out. Pure. */
export function planApprovedMeta(
  approval: { at?: number; decidedBy?: string } | undefined,
  formatAt: (at: number) => string = friendly,
): string {
  const who = approval?.decidedBy
  const by =
    who && who in PROCESS_ACCEPTED_BY
      ? [`by ${processAcceptedByWord(who as ProcessDecidedBy)}`]
      : []
  const when = approval?.at !== undefined ? [formatAt(approval.at)] : []
  return [...by, ...when].join(' · ')
}

/**
 * A story's approved plan while the implementation it started runs: read from
 * the implementation run naming its planning run, and who approved the plan at
 * that run's gate, and when. None once the implementation ended or the person
 * dismissed it on that run. Pure.
 */
export function storyPlanApprovedOf(
  runs: readonly Pick<
    ProcessRun,
    'id' | 'projectId' | 'storyId' | 'status' | 'input' | 'ledger' | 'planApprovedDismissedAt'
  >[],
  storyId: string,
  formatAt: (at: number) => string = friendly,
): PlanApprovedView | undefined {
  const implementation = runs.find(
    (r) => r.storyId === storyId && !ENDED.includes(r.status) && storyPlannedByOf(r) !== undefined,
  )
  if (!implementation || implementation.planApprovedDismissedAt !== undefined) return undefined
  const plannedBy = storyPlannedByOf(implementation)!
  const planning = runs.find((r) => r.id === plannedBy)
  return {
    key: plannedBy,
    line: PLAN_APPROVED_LINE,
    meta: planApprovedMeta(planning ? storyPlanApprovalOf(planning) : undefined, formatAt),
    runId: implementation.id,
    ...(implementation.projectId ? { projectId: implementation.projectId } : {}),
    on: 'run',
  }
}

/** A group's approved plan, once its group run was released to build it, until the person dismissed it. Pure. */
export function groupPlanApprovedOf(
  view: GroupPlanView | undefined,
  formatAt: (at: number) => string = friendly,
): PlanApprovedView | undefined {
  if (!view?.approved || view.planApprovedDismissedAt !== undefined) return undefined
  return {
    key: view.groupRunId,
    line: PLAN_APPROVED_LINE,
    meta: planApprovedMeta(view.approved, formatAt),
    runId: view.groupRunId,
    on: 'group-run',
  }
}

/**
 * Whether a group run shows its plan: while held for planning, then — approved
 * and released — while its implementation runs. Pure.
 */
export function groupPlanShows(run: { held: boolean; planned: boolean; status: string }): boolean {
  if (run.held) return true
  return run.planned && !ENDED.includes(run.status as ProcessRunStatus)
}
