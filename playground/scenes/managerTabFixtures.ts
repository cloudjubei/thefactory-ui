import type { ProcessRun, ProcessRunManager } from 'thefactory-tools/types'

export type ManagerTabCase = 'idle' | 'acting' | 'spent'

/** The moment every state is drawn at. */
export const MANAGER_TAB_NOW = 10 * 60 * 60_000

export const MANAGER_TAB_CASES: readonly { id: ManagerTabCase; label: string; note: string }[] = [
  {
    id: 'idle',
    label: 'Idle',
    note: 'Nothing stopped yet: the frozen manager, nothing used of its limits.',
  },
  {
    id: 'acting',
    label: 'Looking at a stop',
    note: 'Its turn is under way on a failed step: two turns and $1.40 used so far.',
  },
  {
    id: 'spent',
    label: 'Budget used up',
    note: 'Its turns are used up: the stop came to you, and the tab says so.',
  },
]

export const managerTabCase = (value: string | null | undefined): ManagerTabCase =>
  MANAGER_TAB_CASES.find((c) => c.id === value)?.id ?? 'idle'

const turnCost = (from: number, minutes: number, costUsd: number) => ({
  runId: 'run-manager-tab',
  parkedAt: MANAGER_TAB_NOW - 30 * 60_000,
  turnStartedAt: from,
  from,
  to: from + minutes * 60_000,
  cost: { costUsd },
})

const MANAGERS: Record<ManagerTabCase, ProcessRunManager | undefined> = {
  idle: undefined,
  acting: {
    turn: {
      runId: 'run-manager-tab',
      parkedAt: MANAGER_TAB_NOW - 30 * 60_000,
      signature: 'fake-signature',
      startedAt: MANAGER_TAB_NOW - 2 * 60_000,
      chatContextId: 'fake-run-chat',
    },
    turnCosts: [
      turnCost(MANAGER_TAB_NOW - 3 * 60 * 60_000, 6, 0.6),
      turnCost(MANAGER_TAB_NOW - 25 * 60_000, 9, 0.8),
    ],
  },
  spent: {
    escalation: {
      runId: 'run-manager-tab',
      parkedAt: MANAGER_TAB_NOW - 30 * 60_000,
      at: MANAGER_TAB_NOW - 5 * 60_000,
      signature: 'fake-signature',
      why: 'budget',
      what: 'Implement failed.',
      found: 'The manager used its 3 of 3 turns for this run, so this stop is yours.',
      tried: ['Retried the step with the failing test named.'],
      recommendation: 'Answer this stop yourself, or raise the manager’s limits for runs like it.',
    },
    turnCosts: [
      turnCost(MANAGER_TAB_NOW - 5 * 60 * 60_000, 7, 0.5),
      turnCost(MANAGER_TAB_NOW - 3 * 60 * 60_000, 8, 0.7),
      turnCost(MANAGER_TAB_NOW - 60 * 60_000, 5, 0.4),
    ],
    questions: 1,
  },
}

/** A run waiting at a failed step, its manager in the case's state. */
export function managerTabRun(which: ManagerTabCase): ProcessRun {
  const manager = MANAGERS[which]
  return {
    id: 'run-manager-tab',
    projectId: 'p',
    scope: { kind: 'project', projectId: 'p' },
    title: 'Video export',
    status: which === 'idle' ? 'running' : 'parked',
    ...(which === 'idle'
      ? {}
      : {
          park: {
            reason: 'step-failed',
            stepId: 'implement',
            message: 'Implement failed: 2 tests fail.',
            parkedAt: MANAGER_TAB_NOW - 30 * 60_000,
          },
        }),
    input: {
      runner: 'cli',
      cliRunner: { cli: 'claude-code', model: 'claude-opus-5-5' },
      manager: {
        limits: { turns: 3, spendUsd: 5, wallClockMs: 60 * 60_000, questions: 3 },
        autonomy: 'act',
      },
    },
    plan: {
      definitionId: 'story-default',
      definitionScope: 'global',
      definitionVersion: 1,
      name: 'Story',
      steps: [{ id: 'implement', name: 'Implement', kind: 'agent' }],
      loops: [],
      frozenAt: 0,
    },
    loopCounts: {},
    ledger: [],
    startedAt: 1,
    updatedAt: 1,
    ...(manager ? { manager } : {}),
  } as ProcessRun
}
