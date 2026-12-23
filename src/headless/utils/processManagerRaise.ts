import { PROCESS_RUN_TERMINAL_STATUSES } from 'thefactory-tools/constants'
import type {
  ProcessManagerLimitKey,
  ProcessManagerLimits,
  ProcessRun,
  ProcessRunStatus,
} from 'thefactory-tools/types'

import { processManagerLimitAmount } from './processManagerBudgetView'
import type { ProcessManagerBudgetView } from './processManagerBudgetViewTypes'
import {
  PROCESS_MANAGER_LIMITS_COPY,
  PROCESS_MANAGER_LIMIT_STEPS,
} from './processManagerRaiseConstants'
import type {
  ProcessManagerRaise,
  ProcessManagerRaiseOffer,
  ProcessManagerRaiseRow,
} from './processManagerRaiseTypes'

function floorOf(budget: ProcessManagerBudgetView, key: ProcessManagerLimitKey): number {
  return Math.max(budget.limits[key], budget.used[key])
}

/**
 * Whether a top-level run's or a group run's manager limits can still be raised
 * from its Manager chip: never once it ended, which the host refuses for the
 * run it judges. Pure.
 */
export function processManagerRaisable(run: { status: ProcessRunStatus }): boolean {
  return !PROCESS_RUN_TERMINAL_STATUSES.includes(run.status)
}

/**
 * What a Manager chip is handed of its limits store: Raise limits while the
 * run it judges takes a raise, and the last refusal's reason whether or not it
 * still does — a raise refused because the run ended as it was sent keeps
 * saying why. Pure.
 */
export function processManagerRaiseOffer(
  raise: ProcessManagerRaise | undefined,
  raisable: boolean,
): ProcessManagerRaiseOffer {
  return {
    ...(raise && raisable ? { raise } : {}),
    ...(raise?.error ? { error: raise.error } : {}),
  }
}

/**
 * Whether a process run's Manager chip offers Raise limits: a top-level run's
 * until it ends; a nested or variant run's always, since the host judges its
 * top-level run, whose manager keeps the limits, and says why when it refuses.
 * Pure.
 */
export function processRunManagerRaisable(
  run: Pick<ProcessRun, 'status' | 'parentRunId'>,
): boolean {
  return run.parentRunId !== undefined || processManagerRaisable(run)
}

/** The Raise limits form as it opens: the limits the manager works to now. Pure. */
export function processManagerRaiseDraft(budget: ProcessManagerBudgetView): ProcessManagerLimits {
  return { ...budget.limits }
}

/**
 * One press of a limit's stepper: up or down by its step, spend kept to whole
 * cents, never below the limit now or what the manager already used of it. Pure.
 */
export function stepProcessManagerLimit(
  budget: ProcessManagerBudgetView,
  draft: ProcessManagerLimits,
  key: ProcessManagerLimitKey,
  direction: 1 | -1,
): ProcessManagerLimits {
  const next = Math.round((draft[key] + direction * PROCESS_MANAGER_LIMIT_STEPS[key]) * 100) / 100
  return { ...draft, [key]: Math.max(floorOf(budget, key), next) }
}

/** The form's steppers in the callout's order: each new value, what it was once changed, and what was used. Pure. */
export function processManagerRaiseRows(
  budget: ProcessManagerBudgetView,
  draft: ProcessManagerLimits,
): ProcessManagerRaiseRow[] {
  return budget.rows.map(({ key, label }) => {
    const used = processManagerLimitAmount(key, budget.used[key])
    return {
      key,
      label,
      value: processManagerLimitAmount(key, draft[key]),
      hint:
        draft[key] === budget.limits[key]
          ? PROCESS_MANAGER_LIMITS_COPY.used(used)
          : PROCESS_MANAGER_LIMITS_COPY.was(
              processManagerLimitAmount(key, budget.limits[key]),
              used,
            ),
      canLower: draft[key] > floorOf(budget, key),
    }
  })
}

/** The limits to send: only the ones the form changed. Pure. */
export function processManagerRaisedLimits(
  budget: ProcessManagerBudgetView,
  draft: ProcessManagerLimits,
): Partial<ProcessManagerLimits> {
  return Object.fromEntries(
    budget.rows
      .map(({ key }) => key)
      .filter((key) => draft[key] !== budget.limits[key])
      .map((key) => [key, draft[key]]),
  )
}

/**
 * Where Also-for-new-runs keeps raised limits, by name: the group of a group
 * run's leg (`groupId`), else the run's own project or group. Pure.
 */
export function processManagerSavesIn(
  run: Pick<ProcessRun, 'scope'>,
  groupId: string | undefined,
  nameOf: {
    project: (projectId: string) => string | undefined
    group: (groupId: string) => string | undefined
  },
): string | undefined {
  if (groupId) return nameOf.group(groupId)
  return run.scope.kind === 'project'
    ? nameOf.project(run.scope.projectId)
    : nameOf.group(run.scope.groupId)
}
