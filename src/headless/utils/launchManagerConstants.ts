import type {
  ProcessManagerAutonomy,
  ProcessManagerLimitKey,
  WorkQueueScope,
} from 'thefactory-tools/types'

import type { LaunchManagerPick } from './launchManagerTypes'
import { NO_LAUNCH_AGENT_PICK } from './launchAgentPickConstants'

/** Nothing picked for the manager: it starts from the agent's ask, the scope's defaults and the run's model. */
export const NO_LAUNCH_MANAGER_PICK: LaunchManagerPick = { model: NO_LAUNCH_AGENT_PICK, limits: {} }

/** The manager's limits, in the order the card shows them. */
export const LAUNCH_MANAGER_LIMIT_KEYS: readonly ProcessManagerLimitKey[] = [
  'turns',
  'spendUsd',
  'wallClockMs',
  'questions',
]

/** Each limit's field: its name, unit and what it covers. */
export const LAUNCH_MANAGER_LIMIT_LABELS: Record<
  ProcessManagerLimitKey,
  { label: string; unit: string; hint: string }
> = {
  turns: { label: 'Manager turns', unit: 'turns', hint: 'Its looks over the whole run.' },
  spendUsd: { label: 'Manager spend', unit: '$', hint: 'What its turns may cost together.' },
  wallClockMs: { label: 'Manager time', unit: 'minutes', hint: 'Its turns’ time together.' },
  questions: { label: 'Questions', unit: 'questions', hint: 'What it may ask you.' },
}

/** How far the manager goes, the most careful first. */
export const PROCESS_MANAGER_AUTONOMY_OPTIONS: ReadonlyArray<{
  value: ProcessManagerAutonomy
  label: string
  hint: string
}> = [
  { value: 'recommend', label: 'Recommend', hint: 'Prepares each answer for one click.' },
  { value: 'act', label: 'Act', hint: 'Settles what it may, hands you the rest.' },
  { value: 'fullAuto', label: 'Full auto', hint: 'Acts, and asks only what it must.' },
]

export const LAUNCH_MANAGER_COPY = {
  heading: 'Manager',
  model: 'Model',
  fallback: 'Fallback',
  clearFallback: 'Clear',
  limits: 'Limits',
  autonomy: 'How far it goes',
  runModel: 'Run’s model',
  chip: (model: string) => `Manager · ${model}`,
  defaultPlaceholder: (text: string) => `Default: ${text}`,
  askedPlaceholder: (text: string) => `Agent asked: ${text}`,
  invalidAmount: 'Enter an amount above 0.',
  invalidWhole: 'Enter a whole number above 0.',
  invalidMinutes: 'Enter a whole number of minutes above 0.',
} as const

/** Whose defaults a launch card reads when it does not know its scope. */
export const LAUNCH_MANAGER_OVERSEER_SCOPE: WorkQueueScope = { kind: 'overseer' }
