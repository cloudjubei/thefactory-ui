import type {
  ProcessLedgerEntry,
  ProcessPlan,
  ProcessRun,
  ProcessTimeBreakdown,
} from 'thefactory-tools/types'

export const QUEUED_NOW = 1_760_000_000_000
const MIN = 60_000

export const QUEUED_CHECK_STEP = { kind: 'check' as const }

const HOST_REASON = 'Waiting for the machine: 2 heavy jobs are running'
const PROJECT_REASON = 'Waiting for another check run of this project to finish'

const PLAN: ProcessPlan = {
  definitionId: 'feature-default',
  definitionScope: 'global',
  definitionVersion: 1,
  name: 'Feature',
  frozenAt: 0,
  steps: [
    { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
    { id: 'checks', name: 'Checks', kind: 'check' },
    { id: 'code-review', name: 'Code review', kind: 'judge' },
  ],
  loops: [],
}

function checksAttempt(over: Partial<ProcessLedgerEntry>): ProcessLedgerEntry {
  return {
    id: 'checks-1',
    stepId: 'checks',
    iteration: 1,
    status: 'running',
    startedAt: QUEUED_NOW - 10 * MIN,
    ...over,
  }
}

const WAITED_MS = 6 * MIN + 30_000

export const QUEUED_CHECK_RESULTS: NonNullable<ProcessLedgerEntry['checks']> = [
  {
    id: 'build',
    label: 'Build',
    kind: 'command',
    category: 'build',
    status: 'passed',
    durationMs: 41_000,
    summary: 'Command succeeded',
    ranIn: 'host',
  },
  {
    id: 'test',
    label: 'Unit tests',
    kind: 'command',
    category: 'test',
    status: 'passed',
    durationMs: 190_000,
    summary: '17770/17770 passed',
    testCount: { total: 17770, passed: 17770, failed: 0, skipped: 0 },
    ranIn: 'host',
  },
]

/** How the finished checks' time reads: their own work counted, the wait for a slot beside it. */
export const QUEUED_DONE_TIME: ProcessTimeBreakdown = {
  thinkingMs: 0,
  toolMs: 0,
  systemMs: 3 * MIN + 51_000,
  otherMs: 0,
  runningMs: 0,
  waitingMs: WAITED_MS,
  queuedMs: WAITED_MS,
  tools: [],
}

export const QUEUED_DONE_WORK_MS = 3 * MIN + 51_000

/** Each place a checks step can be in the machine's line, from waiting to done. */
export type QueuedCheckStateId =
  | 'queued-next'
  | 'queued-in-line'
  | 'queued-for-project'
  | 'queued-for-project-holder-waits'
  | 'running'
  | 'done'

export type QueuedCheckState = {
  id: QueuedCheckStateId
  title: string
  description: string
  attempt: ProcessLedgerEntry
}

export const QUEUED_CHECK_STATES: readonly QueuedCheckState[] = [
  {
    id: 'queued-next',
    title: 'Waiting for a slot, next in line',
    description:
      'Heavy work shares the machine: the checks wait for a slot, next in line, with how long so far and the host’s reason beneath.',
    attempt: checksAttempt({
      queued: {
        reason: HOST_REASON,
        since: QUEUED_NOW - 4 * MIN - 12_000,
        scope: 'host',
        position: 1,
      },
    }),
  },
  {
    id: 'queued-in-line',
    title: 'Waiting for a slot, 3rd in line',
    description: 'Two others are ahead in the machine’s line: the place moves up as they start.',
    attempt: checksAttempt({
      queued: { reason: HOST_REASON, since: QUEUED_NOW - MIN - 40_000, scope: 'host', position: 3 },
    }),
  },
  {
    id: 'queued-for-project',
    title: 'Waiting behind its project',
    description:
      'Another check run of the same project holds its turn: the step says so in the host’s words, with its place, and names the run and step holding the turn and for how long.',
    attempt: checksAttempt({
      queued: {
        reason: PROJECT_REASON,
        since: QUEUED_NOW - MIN - 3_000,
        scope: 'project',
        position: 1,
        holder: {
          kind: 'check',
          label: '/work/thefactory-tools',
          since: QUEUED_NOW - 7 * MIN - 20_000,
          owner: {
            title: 'Speed up checks',
            reason: 'Checks',
            runId: 'run-other',
            stepId: 'checks',
          },
        },
      },
    }),
  },
  {
    id: 'queued-for-project-holder-waits',
    title: 'Behind a holder waiting for a slot',
    description:
      'The run holding the project’s turn got it but still waits for a slot on the machine itself: the holder line says so, so the wait is not mistaken for a stuck check.',
    attempt: checksAttempt({
      queued: {
        reason: PROJECT_REASON,
        since: QUEUED_NOW - 40_000,
        scope: 'project',
        position: 2,
        holder: {
          kind: 'check',
          label: '/work/thefactory-tools',
          since: QUEUED_NOW - 25_000,
          owner: {
            title: 'Fix login',
            reason: 'Agent check',
            runId: 'run-agent',
            stepId: 'implement',
          },
          waitingForMachine: true,
        },
      },
    }),
  },
  {
    id: 'running',
    title: 'Running',
    description: 'Its slot came: the checks run, and the wait is gone from the row.',
    attempt: checksAttempt({
      startedAt: QUEUED_NOW - WAITED_MS - 2 * MIN,
      queuedMs: WAITED_MS,
      queuedFor: [{ reason: HOST_REASON, ms: WAITED_MS }],
    }),
  },
  {
    id: 'done',
    title: 'Done after waiting',
    description:
      'Each check’s result; its time counts the checks’ own work, the wait for a slot beside it and not counted.',
    attempt: checksAttempt({
      status: 'done',
      outcome: 'passed',
      startedAt: QUEUED_NOW - WAITED_MS - QUEUED_DONE_WORK_MS,
      endedAt: QUEUED_NOW,
      queuedMs: WAITED_MS,
      queuedFor: [{ reason: HOST_REASON, ms: WAITED_MS }],
      checks: QUEUED_CHECK_RESULTS,
    }),
  },
]

/** The state at `id`, the first when there is none such. */
export function queuedCheckState(id: string | null): QueuedCheckState {
  return QUEUED_CHECK_STATES.find((one) => one.id === id) ?? QUEUED_CHECK_STATES[0]!
}

/** A feature run on its checks step, the checks attempt as given. */
export function queuedCheckRun(attempt: ProcessLedgerEntry): ProcessRun {
  return {
    id: 'run-queued-checks',
    scope: { kind: 'project', projectId: 'thefactory-tools' },
    projectId: 'thefactory-tools',
    title: 'One work queue for the whole backend',
    status: 'running',
    cursor: { stepId: 'checks', iteration: 1 },
    loopCounts: {},
    startedAt: QUEUED_NOW - 40 * MIN,
    updatedAt: QUEUED_NOW,
    plan: PLAN,
    ledger: [
      {
        id: 'implement-1',
        stepId: 'implement',
        iteration: 1,
        status: 'done',
        outcome: 'passed',
        summary: 'One queue holds checks, builds and compiles across the machine.',
        startedAt: QUEUED_NOW - 40 * MIN,
        endedAt: QUEUED_NOW - 12 * MIN,
      },
      attempt,
    ],
  } as ProcessRun
}
