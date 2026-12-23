import type { ProcessGroupRun, ProcessManagerLimits, ProcessRun } from 'thefactory-tools/types'
import { PROCESS_MANAGER_LIMITS_COPY } from 'thefactory-ui/headless'

export type ManagerChipCase =
  | 'chip-closed'
  | 'callout-open'
  | 'raise-form'
  | 'raise-applied'
  | 'group-run-header'
  | 'group-run-callout'
  | 'group-run-raise-form'
  | 'group-run-phone'

/** The cases drawn on a group run's own header instead of a run's. */
export const MANAGER_CHIP_GROUP_CASES: readonly ManagerChipCase[] = [
  'group-run-header',
  'group-run-callout',
  'group-run-raise-form',
  'group-run-phone',
]

/** The moment every state is drawn at. */
export const MANAGER_CHIP_NOW = 10 * 60 * 60_000

export const MANAGER_CHIP_CASES: readonly { id: ManagerChipCase; label: string; note: string }[] = [
  {
    id: 'chip-closed',
    label: 'Chip, questions used up',
    note: 'The manager used its 5 questions: the chip’s dot is the stuck colour before any click.',
  },
  {
    id: 'callout-open',
    label: 'Callout open',
    note: 'Why it handed over, then a bar per limit with the used-up one first and in the stuck colour, Cost so far and Raise limits.',
  },
  {
    id: 'raise-form',
    label: 'Raise limits',
    note: 'Steppers with the new values: Questions raised to 10 (was 5, used 5), the rest as they are. Apply to this run, Cancel, and the tick box for new runs in the project.',
  },
  {
    id: 'raise-applied',
    label: 'Raised',
    note: 'Applied: the new limits show at once, the dot is back to done and the hand-over line is gone while the manager takes the stop back.',
  },
  {
    id: 'group-run-header',
    label: 'Group run header',
    note: 'A group run’s own manager in the group run’s header, the same chip as a run’s: its model, the dot done while no limit is used up.',
  },
  {
    id: 'group-run-callout',
    label: 'Group run callout',
    note: 'The same callout for the group run’s own manager: its model and autonomy, a bar per limit and Raise limits.',
  },
  {
    id: 'group-run-raise-form',
    label: 'Group run Raise limits',
    note: 'Raise limits on a group run raises its own and those of its live projects below them; the tick box keeps them for new runs in the group.',
  },
  {
    id: 'group-run-phone',
    label: 'Group run header, phone',
    note: 'The group run header at 390 px with the Manager chip in its row of chips.',
  },
]

export const managerChipCase = (value: string | null | undefined): ManagerChipCase =>
  MANAGER_CHIP_CASES.find((c) => c.id === value)?.id ?? 'chip-closed'

const RUN_ID = 'run-manager-chip'
const PARKED_AT = MANAGER_CHIP_NOW - 60 * 60_000

const turnCost = (index: number, minutes: number, costUsd: number) => ({
  runId: RUN_ID,
  parkedAt: PARKED_AT,
  turnStartedAt: PARKED_AT + index * 5 * 60_000,
  from: PARKED_AT + index * 5 * 60_000,
  to: PARKED_AT + index * 5 * 60_000 + minutes * 60_000,
  cost: { costUsd },
})

/** A story run waiting at its sign-off, its manager out of questions: 5/5 questions, 12/20 turns, $1.38/$10, 26m/2h. */
export const MANAGER_CHIP_RUN: ProcessRun = {
  id: RUN_ID,
  projectId: 'thefactory-tools',
  scope: { kind: 'project', projectId: 'thefactory-tools' },
  title: 'thefactory-video: video in its own package',
  status: 'parked',
  park: { reason: 'gate', stepId: 'sign-off', message: 'Sign off?', parkedAt: PARKED_AT },
  input: {
    manager: {
      limits: { turns: 20, spendUsd: 10, wallClockMs: 2 * 60 * 60_000, questions: 5 },
      autonomy: 'act',
    },
  },
  manager: {
    questions: 5,
    turnCosts: [
      ...Array.from({ length: 11 }, (_, i) => turnCost(i, 2, 0.11)),
      turnCost(11, 4, 0.17),
    ],
    escalation: {
      runId: RUN_ID,
      parkedAt: PARKED_AT,
      at: MANAGER_CHIP_NOW - 48 * 60_000,
      signature: 'fake-signature',
      why: 'budget',
      what: 'Sign off?',
      found: 'The manager used its 5 of 5 questions for this run, so this stop is yours.',
      tried: [],
      recommendation: 'Answer this stop yourself, or raise the manager’s limits for runs like it.',
    },
  },
  plan: {
    definitionId: 'story-default',
    definitionScope: 'global',
    definitionVersion: 1,
    name: 'Story',
    steps: [{ id: 'sign-off', name: 'Sign-off', kind: 'gate' }],
    loops: [],
    frozenAt: 0,
  },
  loopCounts: {},
  ledger: [],
  startedAt: MANAGER_CHIP_NOW - 9 * 60 * 60_000,
  updatedAt: PARKED_AT,
} as ProcessRun

/** The project new runs would take raised limits in. */
export const MANAGER_CHIP_ALSO_FOR = PROCESS_MANAGER_LIMITS_COPY.alsoFor('TheFactory Tools')

/** Questions raised from 5 to 10, as the form shows it and as Apply sends it. */
export const MANAGER_CHIP_RAISED: Partial<ProcessManagerLimits> = { questions: 10 }

/** A running group run whose own manager its launch froze on Opus 4.1, acting, with a 30-turn limit. */
export const MANAGER_CHIP_GROUP: ProcessGroupRun = {
  id: 'group-run-manager-chip',
  groupId: 'thefactory',
  title: 'Usage accounting across the Overseer',
  status: 'running',
  buildMode: 'on-branch',
  input: {
    manager: {
      model: { runner: 'cli', cli: 'claude-code', model: 'claude-opus-4-1' },
      limits: { turns: 30, spendUsd: 10, wallClockMs: 2 * 60 * 60_000, questions: 5 },
      autonomy: 'act',
    },
  },
  legs: [
    {
      id: 'thefactory-backend',
      projectId: 'thefactory-backend',
      storyId: 'story-backend',
      title: 'Usage ledger',
      dependsOn: [],
      status: 'running',
      runId: 'run-backend',
    },
    {
      id: 'thefactory-ui',
      projectId: 'thefactory-ui',
      storyId: 'story-ui',
      title: 'Usage page',
      dependsOn: ['thefactory-backend'],
      status: 'blocked',
    },
  ],
  startedAt: MANAGER_CHIP_NOW - 2 * 60 * 60_000,
  updatedAt: MANAGER_CHIP_NOW - 60_000,
}

/** The group new runs would take a group run's raised limits in. */
export const MANAGER_CHIP_GROUP_ALSO_FOR = PROCESS_MANAGER_LIMITS_COPY.alsoFor('TheFactory')

/** Turns raised from 30 to 40 on the group run, as the form shows it. */
export const MANAGER_CHIP_GROUP_RAISED: Partial<ProcessManagerLimits> = { turns: 40 }
