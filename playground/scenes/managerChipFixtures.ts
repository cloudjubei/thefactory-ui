import type { ProcessGroupRun, ProcessManagerLimits, ProcessRun } from 'thefactory-tools/types'
import { PROCESS_MANAGER_LIMITS_RAISE_ENDED } from 'thefactory-tools/constants'
import { PROCESS_MANAGER_LIMITS_COPY } from 'thefactory-ui/headless'

export type ManagerChipCase =
  | 'chip-closed'
  | 'callout-open'
  | 'raise-form'
  | 'raise-applied'
  | 'run-ended'
  | 'run-ended-refused'
  | 'variant-run'
  | 'group-run-header'
  | 'group-run-callout'
  | 'group-run-raise-form'
  | 'group-run-phone'
  | 'group-run-ended'
  | 'group-run-ended-refused'

/** The cases drawn on a group run's own header instead of a run's. */
export const MANAGER_CHIP_GROUP_CASES: readonly ManagerChipCase[] = [
  'group-run-header',
  'group-run-callout',
  'group-run-raise-form',
  'group-run-phone',
  'group-run-ended',
  'group-run-ended-refused',
]

/** The cases whose run or group run has ended: the callout open, read-only. */
export const MANAGER_CHIP_ENDED_CASES: readonly ManagerChipCase[] = [
  'run-ended',
  'run-ended-refused',
  'group-run-ended',
  'group-run-ended-refused',
]

/** Why the last raise was refused in each case that shows it, in the host's words. */
export const MANAGER_CHIP_REFUSED: Partial<Record<ManagerChipCase, string>> = {
  'run-ended-refused': PROCESS_MANAGER_LIMITS_RAISE_ENDED,
  'group-run-ended-refused': PROCESS_MANAGER_LIMITS_RAISE_ENDED,
}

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
    id: 'run-ended',
    label: 'Run ended',
    note: 'An ended top-level run’s chip still opens its limits, read-only: no Raise limits, which the host refuses once that run has ended. A variant run’s page of an ended top-level run is read-only too.',
  },
  {
    id: 'run-ended-refused',
    label: 'Run ended, raise refused',
    note: 'The run ended just as a raise was sent: the limits are back to what they were and the callout keeps why, with no Raise limits. Reviving the run brings Raise limits back and drops the reason.',
  },
  {
    id: 'variant-run',
    label: 'Variant run',
    note: 'A variant’s own page, the variant done while its top-level run goes on: the chip shows that run’s manager, its limits and what it used, which is what Raise limits changes. Until that run is read there is no chip.',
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
  {
    id: 'group-run-ended',
    label: 'Group run ended',
    note: 'An ended group run’s chip opens its limits read-only, as an ended run’s does: no Raise limits. Its header offers Delete in place of Stop, as the real page does (in the ⋯ menu on the web).',
  },
  {
    id: 'group-run-ended-refused',
    label: 'Group run ended, raise refused',
    note: 'The group run ended just as a raise was sent: the callout keeps why, with no Raise limits, as an ended run’s does.',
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

/** The same run once it has ended: its manager used 2 of its 5 questions, and its limits can no longer be raised. */
export const MANAGER_CHIP_RUN_ENDED: ProcessRun = {
  ...MANAGER_CHIP_RUN,
  status: 'succeeded',
  park: undefined,
  manager: { ...MANAGER_CHIP_RUN.manager, questions: 2, escalation: undefined },
  endedAt: MANAGER_CHIP_NOW - 5 * 60_000,
  updatedAt: MANAGER_CHIP_NOW - 5 * 60_000,
} as ProcessRun

/** A variant below the run waiting at its sign-off: done, on the limits it was started with. */
export const MANAGER_CHIP_VARIANT: ProcessRun = {
  ...MANAGER_CHIP_RUN_ENDED,
  id: 'run-manager-chip-variant',
  parentRunId: RUN_ID,
  title: 'Variant B: video in its own package',
  input: {
    manager: {
      limits: { turns: 20, spendUsd: 10, wallClockMs: 2 * 60 * 60_000, questions: 3 },
      autonomy: 'act',
    },
  },
  manager: undefined,
} as ProcessRun

/** The group run once it has ended: every project merged. */
export const MANAGER_CHIP_GROUP_ENDED: ProcessGroupRun = {
  ...MANAGER_CHIP_GROUP,
  status: 'succeeded',
  legs: MANAGER_CHIP_GROUP.legs.map((leg) => ({ ...leg, status: 'integrated' as const })),
  endedAt: MANAGER_CHIP_NOW - 5 * 60_000,
  updatedAt: MANAGER_CHIP_NOW - 5 * 60_000,
}
