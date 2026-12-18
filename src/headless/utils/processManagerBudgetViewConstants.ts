import type { ProcessManagerLimitKey } from 'thefactory-tools/types'

/** Each limit's name beside its bar. */
export const PROCESS_MANAGER_BUDGET_LABELS: Record<ProcessManagerLimitKey, string> = {
  turns: 'Turns',
  spendUsd: 'Spend',
  wallClockMs: 'Time',
  questions: 'Questions',
}

const countedUp = (limit: string, one: string): string =>
  limit === '1' ? `its 1 ${one} is used up` : `its ${limit} ${one}s are used up`

/** Why the manager handed its stops over, by the limit it used up, e.g. "Handed to you: its 5 questions are used up." */
export const PROCESS_MANAGER_HANDED_OVER: Record<
  ProcessManagerLimitKey,
  (limit: string) => string
> = {
  questions: (limit) => `Handed to you: ${countedUp(limit, 'question')}.`,
  turns: (limit) => `Handed to you: ${countedUp(limit, 'turn')}.`,
  spendUsd: (limit) => `Handed to you: its ${limit} budget is used up.`,
  wallClockMs: (limit) => `Handed to you: its ${limit} of time is used up.`,
}
