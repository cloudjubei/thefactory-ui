import { PROCESS_MANAGER_LIMIT_KEYS } from 'thefactory-tools/constants'
import { processManagerBudget, processRunManagerSettings } from 'thefactory-tools/utils'
import type { ProcessManagerLimitKey, ProcessRun } from 'thefactory-tools/types'

import { durationLabel } from './processLaunchCaps'
import {
  PROCESS_MANAGER_BUDGET_LABELS,
  PROCESS_MANAGER_TAB_COPY,
} from './processManagerBudgetViewConstants'
import type { ProcessManagerBudgetView } from './processManagerBudgetViewTypes'

function amountOf(key: ProcessManagerLimitKey, value: number): string {
  if (key === 'spendUsd') return `$${value}`
  if (key === 'wallClockMs') return value === 0 ? '0m' : durationLabel(value)
  return String(value)
}

/**
 * The manager's budget on a run's Manager tab, read live off the run: what it
 * used of each limit its launch froze, which one it spent, and what its turns
 * cost so far. Pure.
 */
export function processManagerBudgetView(
  run: Pick<ProcessRun, 'input' | 'manager'>,
): ProcessManagerBudgetView {
  const budget = processManagerBudget({
    limits: processRunManagerSettings(run).limits,
    ...(run.manager ? { manager: run.manager } : {}),
  })
  const rows = PROCESS_MANAGER_LIMIT_KEYS.map((key) => ({
    key,
    label: PROCESS_MANAGER_BUDGET_LABELS[key],
    used: amountOf(key, budget.used[key]),
    limit: amountOf(key, budget.limits[key]),
    fraction: Math.min(1, budget.used[key] / budget.limits[key]),
    spent: budget.used[key] >= budget.limits[key],
  }))
  return {
    rows,
    ...(budget.exhausted
      ? { spent: PROCESS_MANAGER_TAB_COPY.spent(PROCESS_MANAGER_BUDGET_LABELS[budget.exhausted]) }
      : {}),
    cost: amountOf('spendUsd', budget.used.spendUsd),
  }
}
