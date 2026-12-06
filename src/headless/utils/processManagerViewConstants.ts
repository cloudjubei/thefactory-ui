import type { ProcessManagerAutonomy } from 'thefactory-tools/types'

export const PROCESS_MANAGER_SWITCH_ON = 'Manager on'
export const PROCESS_MANAGER_SWITCH_OFF = 'Manager off'
export const PROCESS_MANAGER_SWITCH_DETAIL_ON =
  'The agent manager looks at each stop first and settles what it may — never a sign-off, a stop, a delete or spend. Switch it off to have every stop come straight to you.'
export const PROCESS_MANAGER_SWITCH_DETAIL_OFF =
  'Every stop comes straight to you. Switch the agent manager on to have it look first.'
export const PROCESS_MANAGER_SWITCH_DETAIL_REVERSED =
  'Off because you undid one of its actions — it never repeats that. Switch it on again to let it look at the next stop.'

/** How often a stopped run's page refreshes how long its stop has waited. */
export const PROCESS_PARKED_TICK_MS = 60_000

/** How long ago the manager handed a stop to the person, from `timeAgo`, e.g. "Handed to you 3 hours ago". */
export const PROCESS_MANAGER_HANDED_ON = (ago: string): string => `Handed to you ${ago}`
/** The escalated status line with how long it has waited on the person. */
export const PROCESS_MANAGER_ESCALATED_STATUS = (label: string, ago: string): string =>
  `${label} · ${ago}`

export const PROCESS_MANAGER_FOUND_LABEL = 'What it found'
export const PROCESS_MANAGER_TRIED_LABEL = 'What it tried'
export const PROCESS_MANAGER_RECOMMENDS_LABEL = 'What it recommends'
export const PROCESS_MANAGER_PRE_READ_TITLE = 'The manager’s pre-read'
export const PROCESS_MANAGER_OPEN_CHAT_LABEL = 'Open the run’s chat'

/** The project setting's label and what it means. */
export const PROCESS_MANAGER_PROJECT_LABEL = 'Agent manager'
export const PROCESS_MANAGER_PROJECT_DETAIL =
  'Looks at each stop of this project’s runs first and settles what it may — never a sign-off, a stop, a delete or spend. A process or a launch can still say otherwise.'
export const PROCESS_MANAGER_AUTONOMY_LABEL = 'How far it goes'

/** Each autonomy as the setting offers it. */
export const PROCESS_MANAGER_AUTONOMY_OPTIONS: ReadonlyArray<{
  value: ProcessManagerAutonomy
  label: string
}> = [
  { value: 'act', label: 'Act — carry out what it may, hand on the rest' },
  { value: 'recommend', label: 'Recommend — prepare each answer for one click' },
  { value: 'observe', label: 'Observe — diagnose and post its card only' },
]
