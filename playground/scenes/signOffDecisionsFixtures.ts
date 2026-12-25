import type { ProcessLedgerEntry, ProcessRun, ProcessStepState } from 'thefactory-tools/types'

const DAY = 86_400_000
const AT = Date.UTC(2026, 11, 20, 9, 30)
const BY_YOU = { decidedBy: 'person', decidedVia: 'web' } as const

const attempt = (id: string, over: Partial<ProcessLedgerEntry>): ProcessLedgerEntry => ({
  id,
  stepId: 'sign-off',
  iteration: 1,
  status: 'done',
  outcome: 'failed',
  startedAt: AT,
  ...over,
})

const ENTRIES: ProcessLedgerEntry[] = [
  attempt('sign-off-1', {
    override: {
      choice: 'request-changes',
      at: AT,
      note: 'Keep the dates as they are typed.',
      ...BY_YOU,
    },
  }),
  attempt('sign-off-2', { outcome: 'skipped', summary: 'Closed for a review of new commits.' }),
  attempt('sign-off-3', {
    outcome: 'passed',
    override: {
      choice: 'approve',
      at: AT + 3 * DAY,
      note: 'Good now.',
      integration: 'merge',
      ...BY_YOU,
    },
  }),
]

/** A project's run whose sign-off was answered twice more with words no attempt of it keeps. */
export const SIGN_OFF_DECISIONS_RUN = {
  id: 'run-export-decided',
  projectId: 'thefactory-tools',
  scope: { kind: 'project', projectId: 'thefactory-tools' },
  title: 'Export the board as CSV',
  status: 'succeeded',
  loopCounts: {},
  input: {},
  startedAt: AT,
  updatedAt: AT + 3 * DAY,
  plan: {
    definitionId: 'project-default',
    definitionScope: 'global',
    definitionVersion: 1,
    name: 'Project work',
    frozenAt: AT,
    steps: [{ id: 'sign-off', name: 'Sign-off', kind: 'gate' }],
    loops: [],
  },
  ledger: ENTRIES,
  workBranch: { name: 'factory/export-csv', baseRef: 'main', baseSha: 'a'.repeat(40) },
  stopAnswers: [
    {
      reason: 'gate',
      stepId: 'sign-off',
      entryId: 'sign-off-1',
      choice: 'update-base',
      note: 'Take ours where the export settings clash.',
      at: AT + DAY,
      decision: BY_YOU,
    },
    {
      reason: 'gate',
      stepId: 'sign-off',
      entryId: 'sign-off-2',
      choice: 'approve',
      note: 'Fine by me once the last commits are reviewed.',
      at: AT + 2 * DAY,
      decision: BY_YOU,
    },
  ],
} as unknown as ProcessRun

export const SIGN_OFF_DECISIONS_STATE = {
  step: SIGN_OFF_DECISIONS_RUN.plan.steps[0],
  status: 'done',
  outcome: 'passed',
  attempts: ENTRIES.length,
  latest: ENTRIES.at(-1),
  entries: ENTRIES,
  current: false,
  requeued: false,
} as unknown as ProcessStepState
