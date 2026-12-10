import type { ProcessDecidedBy, ProcessRun, ProcessRunStatus } from 'thefactory-tools/types'
import { storyPlanApprovalOf, storyPlannedByOf } from 'thefactory-tools/utils'

import type { GroupPlanView } from './groupPlanGateTypes'
import {
  PLAN_APPROVED_BUILDING_LINE,
  PLAN_APPROVED_COPY,
  PLAN_APPROVED_LINE,
} from './planApprovedConstants'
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

/**
 * The run building a planning run's approved plan — the run of the same story
 * that names it as `plannedBy`, one still going first — as the planning run's
 * page shows it: "Plan approved · building in “<run>”", who approved it and
 * when, and a link to it. Kept once the build ends and whatever was dismissed
 * on the story page, since it is the way to the build. `undefined` while no
 * run builds the plan. Pure.
 */
export function planningRunBuildOf(
  runs: readonly Pick<ProcessRun, 'id' | 'title' | 'projectId' | 'storyId' | 'status' | 'input'>[],
  planning: Pick<ProcessRun, 'id' | 'storyId' | 'ledger'>,
  formatAt: (at: number) => string = friendly,
): PlanApprovedView | undefined {
  const builds = runs.filter(
    (r) => r.storyId === planning.storyId && storyPlannedByOf(r) === planning.id,
  )
  const build = builds.find((r) => !ENDED.includes(r.status)) ?? builds[0]
  if (!build) return undefined
  return {
    key: planning.id,
    line: PLAN_APPROVED_BUILDING_LINE(build.title.trim() || build.id.slice(0, 8)),
    meta: planApprovedMeta(storyPlanApprovalOf(planning), formatAt),
    runId: build.id,
    ...(build.projectId ? { projectId: build.projectId } : {}),
    on: 'run',
    openLabel: PLAN_APPROVED_COPY.open,
  }
}

/** A group's approved plan, once its group run was released to build it, until the person dismissed it. Pure. */
export function groupPlanApprovedOf(
  view: GroupPlanView | undefined,
  formatAt: (at: number) => string = friendly,
): PlanApprovedView | undefined {
  if (!view?.approved || view.planDismissedAt !== undefined) return undefined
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
 * and released — while its implementation runs; never once the person
 * dismissed it. Pure.
 */
export function groupPlanShows(run: {
  held: boolean
  planned: boolean
  status: string
  dismissed?: boolean
}): boolean {
  if (run.dismissed) return false
  if (run.held) return true
  return run.planned && !ENDED.includes(run.status as ProcessRunStatus)
}
