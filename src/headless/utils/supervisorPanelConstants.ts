import type { SupervisorAction } from './supervisorPanelTypes'

export const SUPERVISOR_PANEL_COPY = {
  /** Where a group's own run stopped, in place of a project's id. */
  group: 'Group',
  switchLabel: 'Supervisor',
  on: 'On: answers routine stops, wakes a run’s manager for the rest, starts queued work.',
  off: 'Off: every stop waits for you.',
  recommended: 'Recommended',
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
  'woke-manager': 'It needs judgement, so the run’s manager looks at it.',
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
  'woke-manager': 'wake the manager',
  'full-auto': 'answer',
}
