import type { ProcessRun } from 'thefactory-tools/types'

import type { ProcessManagerEscalationView, ProcessParkChoice } from '../headless'

/** What the stand-in for the merge chooser offers. */
export const MERGE_LABEL = 'Merge it'
export const CHOOSER_CANCEL_LABEL = 'Not now'

export const RUN = {
  id: 'r1',
  projectId: 'demo',
  scope: { kind: 'project', projectId: 'demo' },
  title: 'Print the menu',
  status: 'parked',
  loopCounts: {},
  input: {},
  startedAt: 0,
  updatedAt: 0,
  plan: {
    definitionId: 'story-default',
    definitionScope: 'global',
    definitionVersion: 1,
    name: 'Story',
    frozenAt: 0,
    steps: [{ id: 'sign-off', name: 'Sign-off', kind: 'gate' }],
    loops: [],
  },
  ledger: [],
} as unknown as ProcessRun

export const NOTE = 'Merge it before the shop opens.'
export const EDITED = 'Merge it after the shop shuts.'
export const APPROVE = 'Approve with a word on timing'

export const DECISION = {
  choices: [
    { choice: 'approve', label: 'Approve', detail: 'Brings it in.', primary: true },
    { choice: 'request-changes', label: 'Request changes', detail: 'Sends it back.' },
  ] as ProcessParkChoice[],
  workBranch: { name: 'factory/menu', baseRef: 'main' },
  manager: {
    reason: 'Your sign-off',
    line: 'Look at it.',
    recommendation: 'Look at it.',
    handedOn: 'Handed to you 1 minute ago',
    what: [],
    found: '',
    tried: [],
    runId: 'r1',
    parkedAt: 5,
    recommendedChoice: 'approve',
    answers: [{ choice: 'approve', label: APPROVE, note: NOTE }],
  } as ProcessManagerEscalationView,
}
