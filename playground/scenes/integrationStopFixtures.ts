import type { ProcessLedgerEntry, ProcessRun } from 'thefactory-tools/types'

const APPROVED_AT = Date.parse('2026-11-18T07:40:00Z')
const STOPPED_AT = APPROVED_AT + 60_000
const CHECKOUT = '/work/thefactory-tools'

const SIGN_OFF: ProcessLedgerEntry = {
  id: 'sign-off-1',
  stepId: 'sign-off',
  iteration: 1,
  status: 'done',
  outcome: 'passed',
  startedAt: APPROVED_AT - 600_000,
  endedAt: APPROVED_AT,
  override: { choice: 'approve', at: APPROVED_AT, integration: 'squash', decidedBy: 'person' },
}

const IN_THE_WAY_ERROR = `dev is checked out at ${CHECKOUT} and could not be moved forward: uncommitted work there in src/index.ts overlaps what it brings in.`

/** f0929e1d's story, approved: its squash could not move dev past another session's uncommitted line in src/index.ts. */
export const INTEGRATION_STOPPED_RUN: ProcessRun = {
  id: 'f0929e1d-af2c-47a8-819f-481a2a51c7d5',
  projectId: 'thefactory-tools',
  scope: { kind: 'project' as const, projectId: 'thefactory-tools' },
  title: 'Check processes outlive a backend restart',
  status: 'parked',
  loopCounts: {},
  startedAt: APPROVED_AT - 7_200_000,
  updatedAt: STOPPED_AT,
  ledger: [SIGN_OFF],
  plan: {
    definitionId: 'story-default',
    definitionScope: 'global',
    definitionVersion: 1,
    name: 'Story',
    steps: [{ id: 'sign-off', name: 'Sign-off', kind: 'gate' }],
    loops: [],
    frozenAt: 0,
  },
  workBranch: {
    name: 'factory/check-processes-outlive-f0929e1d',
    baseRef: 'dev',
    baseSha: '74fde6f5018feb6225bff04c6160de75fe698ca5',
  },
  integration: {
    mode: 'squash',
    status: 'failed',
    error: IN_THE_WAY_ERROR,
    checkoutMove: {
      kind: 'dirty-overlap',
      branch: 'dev',
      worktreePath: CHECKOUT,
      paths: ['src/index.ts'],
      blocking: [{ path: 'src/index.ts', kind: 'dirty-overlap' }],
    },
    at: STOPPED_AT,
  },
  park: {
    reason: 'integration-failed',
    message: `The approved work was not brought into dev: ${IN_THE_WAY_ERROR.replace(/\.$/, '')}. Choose how to go on.`,
    parkedAt: STOPPED_AT,
  },
}

/** The same story when its push was refused instead: nothing in the checkout to wait for. */
export const INTEGRATION_FAILED_OTHERWISE_RUN: ProcessRun = {
  ...INTEGRATION_STOPPED_RUN,
  integration: {
    mode: 'pull-request',
    status: 'failed',
    error: 'The push to origin was refused: the credential has no write access.',
    at: STOPPED_AT,
  },
  park: {
    reason: 'integration-failed',
    message:
      'The approved work was not brought into dev: The push to origin was refused: the credential has no write access. Choose how to go on.',
    parkedAt: STOPPED_AT,
  },
}

/** The story after “Try again once it is clean”: it waits for src/index.ts, held by nobody. */
export const INTEGRATION_WAITING_ON_CHECKOUT_RUN: ProcessRun = {
  ...INTEGRATION_STOPPED_RUN,
  park: {
    reason: 'waiting-on-checkout',
    waitsOnCheckout: { worktreePath: CHECKOUT, branch: 'dev', paths: ['src/index.ts'] },
    message: `Waiting for src/index.ts in ${CHECKOUT} to be committed or set aside — the approved work is brought into dev by itself then.`,
    parkedAt: STOPPED_AT + 30_000,
  },
}
