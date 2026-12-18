/** How often a stopped run's page refreshes how long its stop has waited. */
export const PROCESS_PARKED_TICK_MS = 60_000

/** How long ago the manager handed a stop to the person, from `timeAgo`, e.g. "Handed to you 3 hours ago". */
export const PROCESS_MANAGER_HANDED_ON = (ago: string): string => `Handed to you ${ago}`

export const PROCESS_MANAGER_FOUND_LABEL = 'What it found'
export const PROCESS_MANAGER_TRIED_LABEL = 'What it tried'
export const PROCESS_MANAGER_RECOMMENDS_LABEL = 'What it recommends'
export const PROCESS_MANAGER_PRE_READ_TITLE = 'The manager’s pre-read'
export const PROCESS_MANAGER_OPEN_CHAT_LABEL = 'Open the run’s chat'

/** The words of the waits section: what the manager waits on before it resumes the run itself. */
export const PROCESS_MANAGER_WAITS_COPY = {
  title: 'Waiting on',
  noLimit: 'No time limit',
  since: (duration: string): string => `Waiting ${duration}`,
  unread: (seen: string | undefined): string =>
    seen ? `${seen} · still waiting` : 'Can’t read it now · still waiting',
  chosen: 'You chose this',
  why: 'Why',
  then: {
    retry: 'Then: retry the step',
    'update-base': 'Then: bring the base in',
    resolved: 'Then: tell the agent it’s resolved',
  },
} as const
