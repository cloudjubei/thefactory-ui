import type { SupervisorAction } from './supervisorPanelTypes'

export const SUPERVISOR_PANEL_COPY = {
  /** Where a group's own run stopped, in place of a project's id. */
  group: 'Group',
  switchLabel: 'Supervisor',
  on: 'On: answers routine stops and starts queued work; hands you the rest with an answer ready.',
  off: 'Off: every stop waits for you.',
  fallback: (model: string): string => `On a credit stop it moves the run to ${model}`,
  noFallback: 'No fallback model: a credit stop waits for you.',
  fallbackUses:
    'Also runs the supervisor’s own turns where no model is set, and a run’s manager when that run’s provider is down.',
  fallbackLabel: 'Fallback model',
  clearFallback: 'Clear',
  clearFallbackLabel: 'Clear fallback model',
  fallbackFailed: 'The fallback model did not change.',
  recommended: 'Recommended',
  alreadyBuilt: 'Already built',
  found: 'Agent found',
  showWhy: 'Why',
  hideWhy: 'Less',
  toolAsks: (count: number): string =>
    count === 1 ? '1 tool call waits for approval' : `${count} tool calls wait for approval`,
  switchFailed: 'The supervisor did not switch.',
  loadFailed: 'The supervisor could not be read.',
  noUndoHere: 'Full auto answers only in a project or a group.',
} as const

type ActionKind = SupervisorAction['kind']

/** Why it acted, by what it did; the record keeps only what and how it came out. */
export const SUPERVISOR_ACTION_WHY: Readonly<Record<ActionKind, string>> = {
  answered: 'A routine stop: answered as you would.',
  asked: 'It changes behaviour, so it is yours.',
  approved: 'You approved its ask.',
  'closed-ask': 'What it asked was settled elsewhere.',
  started: 'Next in the queue, with a slot free.',
  refused: 'The start was refused.',
  'agent-started': 'Its rules had no answer, so an agent is looking into it.',
  'agent-acted': 'The agent found the cause and dealt with it.',
  'agent-asked': 'The agent looked into it and asks you.',
  'agent-undecided': 'The agent could not settle it, so it is yours.',
  'agent-failed': 'The agent could not start, so it is yours.',
  'full-auto': 'Full auto answered it by its rules.',
}

/** What "Did:" names when the action carried no tool or choice. */
export const SUPERVISOR_ACTION_DID: Readonly<Record<ActionKind, string>> = {
  answered: 'answer',
  asked: 'ask',
  approved: 'approve',
  'closed-ask': 'close ask',
  started: 'start queued work',
  refused: 'start queued work',
  'agent-started': 'start an agent',
  'agent-acted': 'act',
  'agent-asked': 'ask',
  'agent-undecided': 'hand to you',
  'agent-failed': 'hand to you',
  'full-auto': 'answer',
}
