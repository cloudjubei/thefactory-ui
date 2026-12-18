import { PROCESS_MANAGER_LIMIT_KEYS } from 'thefactory-tools/constants'
import { processManagerBudget, processRunManagerSettings } from 'thefactory-tools/utils'
import type {
  ProcessManagerLimitKey,
  ProcessManagerLimits,
  ProcessRun,
} from 'thefactory-tools/types'

import { durationLabel } from './processLaunchCaps'
import {
  PROCESS_MANAGER_BUDGET_LABELS,
  PROCESS_MANAGER_HANDED_OVER,
} from './processManagerBudgetViewConstants'
import type { ProcessManagerBudgetView } from './processManagerBudgetViewTypes'

/** One limit's amount in its unit: "5", "$10", "2h". Pure. */
export function processManagerLimitAmount(key: ProcessManagerLimitKey, value: number): string {
  if (key === 'spendUsd') return `$${value}`
  if (key === 'wallClockMs') return value === 0 ? '0m' : durationLabel(value)
  return String(value)
}

/** Why the manager handed its stops over once it used up `key` of `limits`. Pure. */
export function processManagerHandedOverLine(
  key: ProcessManagerLimitKey,
  limits: ProcessManagerLimits,
): string {
  return PROCESS_MANAGER_HANDED_OVER[key](processManagerLimitAmount(key, limits[key]))
}

/**
 * The manager's budget on a run, read live off the run: what it used of each
 * limit — its launch's, or a raise made on the page when higher — the one it
 * used up first and why that handed its stops over, and what its turns cost
 * so far. Pure.
 */
export function processManagerBudgetView(
  run: Pick<ProcessRun, 'input' | 'manager'>,
  raised: Partial<ProcessManagerLimits> = {},
): ProcessManagerBudgetView {
  const held = processRunManagerSettings(run).limits
  const over = (key: ProcessManagerLimitKey) => Math.max(held[key], raised[key] ?? 0)
  const limits: ProcessManagerLimits = {
    turns: over('turns'),
    spendUsd: over('spendUsd'),
    wallClockMs: over('wallClockMs'),
    questions: over('questions'),
  }
  const budget = processManagerBudget({ limits, ...(run.manager ? { manager: run.manager } : {}) })
  const rows = PROCESS_MANAGER_LIMIT_KEYS.map((key) => ({
    key,
    label: PROCESS_MANAGER_BUDGET_LABELS[key],
    used: processManagerLimitAmount(key, budget.used[key]),
    limit: processManagerLimitAmount(key, limits[key]),
    fraction: Math.min(1, budget.used[key] / limits[key]),
    spent: budget.used[key] >= limits[key],
  }))
  return {
    rows: [...rows.filter((row) => row.spent), ...rows.filter((row) => !row.spent)],
    limits,
    used: budget.used,
    ...(budget.exhausted
      ? {
          exhausted: budget.exhausted,
          handedOver: processManagerHandedOverLine(budget.exhausted, limits),
        }
      : {}),
    cost: processManagerLimitAmount('spendUsd', budget.used.spendUsd),
  }
}
