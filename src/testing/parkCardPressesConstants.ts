import type { ProcessParkChoice, ProcessRun } from 'thefactory-tools/types'

import type { ProcessManagerEscalationView } from '../headless'

const run = (over: Partial<ProcessRun>): ProcessRun =>
  ({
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
      definitionId: 'feature-default',
      definitionScope: 'global',
      definitionVersion: 1,
      name: 'Feature',
      frozenAt: 0,
      steps: [
        { id: 'implement', name: 'Implement', kind: 'agent', agentType: 'developer' },
        { id: 'checks', name: 'Checks', kind: 'check' },
      ],
      loops: [],
    },
    ledger: [],
    ...over,
  }) as ProcessRun

export const OUT_OF_TURNS = run({
  ledger: [
    {
      id: 'i1',
      stepId: 'implement',
      iteration: 1,
      status: 'done',
      outcome: 'failed',
      startedAt: 0,
      agentStop: 'turn-limit',
      turnLimit: { limitTurns: true, maxTurns: 50 },
    },
  ],
  park: { reason: 'turn-limit', stepId: 'implement', message: 'Out of turns.', parkedAt: 5 },
})

export const OVER_SPEND = run({
  budget: { stepSpendUsdCap: 2 },
  spentUsd: 2.31,
  ledger: [
    {
      id: 'i1',
      stepId: 'implement',
      iteration: 1,
      status: 'done',
      outcome: 'failed',
      startedAt: 0,
      agentStop: 'spend-limit',
      spendStop: { cap: 'step', capUsd: 2, attemptUsd: 2.31 },
      stepSpendUsdCap: 2,
      cost: { costUsd: 2.31 },
    },
  ],
  park: { reason: 'spend-limit', stepId: 'implement', message: 'Over its spend.', parkedAt: 5 },
})

const ASK = {
  kind: 'blocker' as const,
  agent: 'developer',
  title: 'The printer is out of paper',
  detail: 'I cannot print the menu without paper.',
}

export const BLOCKED = run({
  ledger: [
    {
      id: 'i1',
      stepId: 'implement',
      iteration: 1,
      status: 'done',
      outcome: 'waiting',
      startedAt: 0,
      ask: ASK,
    },
  ] as unknown as ProcessRun['ledger'],
  park: {
    reason: 'step-waiting',
    stepId: 'implement',
    ask: ASK,
    message: 'Waiting on you.',
    parkedAt: 5,
  } as unknown as ProcessRun['park'],
})

export const manager = (
  answers: ProcessManagerEscalationView['answers'],
  recommendedChoice?: ProcessManagerEscalationView['recommendedChoice'],
): ProcessManagerEscalationView => ({
  reason: 'A choice only you can make',
  line: 'Look at it.',
  recommendation: 'Look at it.',
  handedOn: 'Handed to you 1 minute ago',
  what: [],
  found: '',
  tried: [],
  runId: 'r1',
  parkedAt: 5,
  answers,
  ...(recommendedChoice ? { recommendedChoice } : {}),
})

/** A story's feature found built before its step starts: nothing was tried yet. */
export const ALREADY_BUILT = run({
  storyId: 's1',
  park: { reason: 'already-built', stepId: 'implement', message: 'Built already.', parkedAt: 5 },
} as Partial<ProcessRun>)

/** Approved work that could not be brought in, stopped at no step. */
export const NOT_BROUGHT_IN = run({
  park: { reason: 'integration-failed', message: 'Not brought in.', parkedAt: 5 },
} as Partial<ProcessRun>)

export const RAISE = 'Raise the limit and try again'
export const NOTED = manager(
  [
    {
      choice: 'retry',
      note: 'Print one page first.',
      why: 'It went round.',
      turnLimit: { limitTurns: true, maxTurns: 80 },
    },
    { choice: 'continue', label: 'Leave the menu as it is' },
  ],
  'retry',
)

/** Every answer a stop can send at once with a note beside it. */
export const NOTED_CHOICES: readonly ProcessParkChoice['choice'][] = [
  'retry',
  'continue',
  'accept-with-follow-ups',
  'recapture',
  'recheck',
  'update-base',
  'resolve-base-conflict',
  'send-to-code-review',
]
export const NOTED_ASK_CHOICES: readonly ProcessParkChoice['choice'][] = [
  'resolved',
  'allow',
  'allow-site',
  'update-base',
  'delegate',
]

/** A run whose stop offers just these choices (`offeredChoices`). */
export const offering = (
  stopped: ProcessRun,
  choices: readonly ProcessParkChoice['choice'][],
): ProcessRun =>
  ({
    ...stopped,
    offered: choices.map((choice) => ({ choice, label: `Do ${choice} now`, detail: 'It goes.' })),
  }) as ProcessRun
