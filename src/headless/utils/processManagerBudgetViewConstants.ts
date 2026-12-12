import type { ProcessManagerLimitKey } from 'thefactory-tools/types'

import type { RunPageTab } from './processManagerBudgetViewTypes'

/** Each limit's name on the Manager tab. */
export const PROCESS_MANAGER_BUDGET_LABELS: Record<ProcessManagerLimitKey, string> = {
  turns: 'Turns',
  spendUsd: 'Spend',
  wallClockMs: 'Time',
  questions: 'Questions',
}

/** The run page's tabs, in order. */
export const RUN_PAGE_TABS: ReadonlyArray<{ value: RunPageTab; label: string }> = [
  { value: 'run', label: 'Run' },
  { value: 'manager', label: 'Manager' },
]

export const PROCESS_MANAGER_TAB_COPY = {
  tabs: 'Run page',
  limits: 'Limits used',
  cost: 'Cost so far',
  conversation: 'Conversation',
  openChat: 'Open its chat',
  noChat: 'Its conversation is in the run’s chat.',
  spent: (label: string) => `${label} used up: every stop now comes to you.`,
} as const
