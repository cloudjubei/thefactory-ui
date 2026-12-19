import {
  DEFAULT_PROCESS_MANAGER_SETTINGS,
  PROCESS_MANAGER_INPUT_KEY,
} from 'thefactory-tools/constants'
import type { ProcessLedgerEntry, ProcessPlan } from 'thefactory-tools/types'
import type { ProcessManagerEscalationView, ProcessRunWithPause } from 'thefactory-ui/headless'
import type { FixtureRoutes } from './onFixtures'

/** A feature run stopped on its checks, whose developer finished the fix by hand. */
export const HAND_FINISH_RUN_ID = 'run-hand-finish'

/** The work branch's tip as the run view read it: where the form starts. */
export const HAND_FINISH_TIP = '4f2a9c81d03b7e6a5c4d3e2f1a0b9c8d7e6f5a4b'

/** The commit the person types over the tip in the flow. */
export const HAND_FINISH_COMMIT = '9e1d2c3'

/** How the host takes the hand-finish in a state. */
export type HandFinishCase = 'sending' | 'refused'

const STOPPED_AT = new Date(2026, 10, 28, 15, 40).getTime()

const PLAN: ProcessPlan = {
  definitionId: 'feature-default',
  definitionScope: 'global',
  definitionVersion: 1,
  name: 'Feature',
  frozenAt: 0,
  steps: [
    { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
    { id: 'checks', name: 'Checks', kind: 'check' },
    { id: 'verify', name: 'Verify', kind: 'agent', agentType: 'verifier' },
    { id: 'code-review', name: 'Code review', kind: 'judge' },
    { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
    { id: 'report', name: 'Report', kind: 'report' },
  ],
  loops: [
    { id: 'checks-fix', from: 'checks', to: 'implement', when: ['failed'], maxIterations: 3 },
  ],
}

const entry = (over: Partial<ProcessLedgerEntry> & Pick<ProcessLedgerEntry, 'id' | 'stepId'>) =>
  ({ iteration: 1, status: 'done', outcome: 'passed', startedAt: 0, ...over }) as ProcessLedgerEntry

/** The run view at the stop: the later steps it may move to, and the work branch's tip. */
export const HAND_FINISH_RUN: ProcessRunWithPause = {
  id: HAND_FINISH_RUN_ID,
  scope: { kind: 'project', projectId: 'thefactory-tools' },
  projectId: 'thefactory-tools',
  title: 'One large-file storage interface, local disk first',
  input: { [PROCESS_MANAGER_INPUT_KEY]: DEFAULT_PROCESS_MANAGER_SETTINGS },
  status: 'parked',
  loopCounts: {},
  startedAt: STOPPED_AT - 2_400_000,
  updatedAt: STOPPED_AT,
  plan: PLAN,
  ledger: [
    entry({ id: 'i1', stepId: 'implement' }),
    entry({ id: 'c1', stepId: 'checks', outcome: 'failed' }),
  ],
  workBranch: {
    name: 'factory/large-file-storage',
    baseRef: 'main',
    baseSha: '105cc1753b1f0f4c2e0d9a8b7c6d5e4f3a2b1c0d',
  },
  workBranchTip: HAND_FINISH_TIP,
  park: {
    reason: 'step-failed',
    stepId: 'checks',
    message: 'Checks failed: the type check found 2 errors in test fixtures.',
    parkedAt: STOPPED_AT,
  },
  handFinishTargets: [
    { stepId: 'verify', label: 'Verify' },
    { stepId: 'code-review', label: 'Code review' },
    { stepId: 'sign-off', label: 'Sign-off' },
    { stepId: 'report', label: 'Report' },
  ],
}

/** The same run stopped at Code review: only the steps after it are offered. */
export const HAND_FINISH_LATE_RUN: ProcessRunWithPause = {
  ...HAND_FINISH_RUN,
  ledger: [
    entry({ id: 'i1', stepId: 'implement' }),
    entry({ id: 'c1', stepId: 'checks' }),
    entry({ id: 'v1', stepId: 'verify' }),
    entry({ id: 'r1', stepId: 'code-review', outcome: 'failed' }),
  ],
  park: {
    reason: 'step-failed',
    stepId: 'code-review',
    message: 'Code review found a missing null check in FileStorage.put.',
    parkedAt: STOPPED_AT,
  },
  handFinishTargets: [
    { stepId: 'sign-off', label: 'Sign-off' },
    { stepId: 'report', label: 'Report' },
  ],
}

/** A run out of turns on Implement. */
export const RAISE_RUN: ProcessRunWithPause = {
  ...HAND_FINISH_RUN,
  id: 'run-raise',
  ledger: [
    entry({
      id: 'i1',
      stepId: 'implement',
      outcome: 'failed',
      turnLimit: { limitTurns: true, maxTurns: 100 },
    }),
  ],
  park: {
    reason: 'turn-limit',
    stepId: 'implement',
    message: 'Implement ran out of turns (100) before it finished.',
    parkedAt: STOPPED_AT,
  },
}

/** The manager's card on it: its pick raises the limit to 250 turns. */
export const RAISE_MANAGER: ProcessManagerEscalationView = {
  runId: 'run-raise',
  parkedAt: STOPPED_AT,
  reason: 'Its tries ran out',
  handedOn: 'Handed to you 2 hours ago',
  what: [],
  found:
    'The storage interface and the local backend are committed with passing tests; it ran out partway through the Design integration.',
  tried: [],
  recommendation: 'Give it 250 turns and have it carry on from its handover.',
  line: 'Give it 250 turns and have it carry on from its handover.',
  recommendedChoice: 'retry',
  moreTries: { verdict: 'helps', why: 'It finished two of three parts in its first 100 turns.' },
  answers: [
    {
      choice: 'retry',
      label: 'Raise the limit to 250 and carry on',
      turnLimit: { limitTurns: true, maxTurns: 250 },
      note: 'Carry on from your handover note: finish the Design integration and its tests.',
      why: 'It finished two of the three parts in its first 100 turns.',
    },
    { choice: 'continue', why: 'Only if the Design integration can come in a later feature.' },
  ],
}

/** What the fixtures' host was sent, for the state to show beside the page. */
export const handFinishSent: { body?: unknown } = {}

function refuse(): never {
  throw new Error('That commit is not on the run’s work branch.')
}

/**
 * The reads the run's page makes, and its hand-finish: left unanswered while
 * `sending`, so the run stays shown going on; refused when `refused`, so the
 * stop and the form come back.
 */
export function handFinishRoutes(which: HandFinishCase): FixtureRoutes {
  return {
    '/api/v1/process-runs/{runId}': () => HAND_FINISH_RUN,
    '/api/v1/process-runs/{runId}/evidence': () => ({ groups: [] }),
    '/api/v1/process-runs/{runId}/ticket-post': () => ({ tickets: [] }),
    '/api/v1/process-runs/{runId}/diagnostics': () => ({}),
    '/api/v1/process-runs/{runId}/cleanup': () => ({ items: [], off: false }),
    'POST /api/v1/process-runs/{runId}/finish-by-hand': (_params, _query, body) => {
      handFinishSent.body = body
      return which === 'refused' ? refuse() : new Promise(() => {})
    },
  }
}
