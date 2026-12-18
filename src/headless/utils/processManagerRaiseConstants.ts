import type { ProcessManagerLimitKey } from 'thefactory-tools/types'

/** How far one press of a stepper moves each limit. */
export const PROCESS_MANAGER_LIMIT_STEPS: Record<ProcessManagerLimitKey, number> = {
  questions: 1,
  turns: 5,
  spendUsd: 5,
  wallClockMs: 30 * 60_000,
}

/** The words of the Manager chip's callout and its Raise limits form. */
export const PROCESS_MANAGER_LIMITS_COPY = {
  callout: 'Manager limits',
  cost: 'Cost so far',
  raise: 'Raise limits',
  raiseTitle: 'Raise the manager’s limits',
  apply: 'Apply to this run',
  cancel: 'Cancel',
  note: 'The manager takes the open stop back once applied.',
  alsoFor: (name: string) => `Also for new runs in ${name}`,
  lower: (label: string) => `Lower ${label}`,
  higher: (label: string) => `Raise ${label}`,
  was: (limit: string, used: string) => `was ${limit}, used ${used}`,
  used: (used: string) => `used ${used}`,
  failed: 'The limits could not be raised.',
} as const
