import type {
  ProcessManagerBudgetUsed,
  ProcessManagerLimitKey,
  ProcessManagerLimits,
} from 'thefactory-tools/types'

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

/** The manager's budget on a run, as the Manager chip's callout shows it. */
export type ProcessManagerBudgetView = {
  /** One row per limit, the used-up ones first. */
  rows: ProcessManagerBudgetRow[]
  /** The limits it works to now, raises included. */
  limits: ProcessManagerLimits
  /** What it used of each. */
  used: ProcessManagerBudgetUsed
  /** The first limit it used up. */
  exhausted?: ProcessManagerLimitKey
  /** Why it handed its stops over, once it used a limit up. */
  handedOver?: string
  /** What its turns cost so far. */
  cost: string
}
