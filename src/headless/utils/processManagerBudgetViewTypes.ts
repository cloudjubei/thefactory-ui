import type { ProcessManagerLimitKey } from 'thefactory-tools/types'

/** One of the manager's limits on the run page: what it used of it, in its unit. */
export type ProcessManagerBudgetRow = {
  key: ProcessManagerLimitKey
  label: string
  used: string
  limit: string
  /** How much of the limit it used, 0–1. */
  fraction: number
  spent: boolean
}

/** The manager's budget on a run, as its Manager tab shows it. */
export type ProcessManagerBudgetView = {
  rows: ProcessManagerBudgetRow[]
  /** Which limit it spent and what that means, once it spent one. */
  spent?: string
  /** What its turns cost so far. */
  cost: string
}

/** The run page's tabs: the run itself, and its manager. */
export type RunPageTab = 'run' | 'manager'
