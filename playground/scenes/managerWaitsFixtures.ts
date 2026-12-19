import type { ProcessManagerHold, ProcessRun } from 'thefactory-tools/types'
import {
  processManagerBudgetView,
  processRunManagerView,
  type ProcessManagerBudgetView,
  type ProcessRunManagerView,
} from 'thefactory-ui/headless'

/** What the run's manager waits on in the scene. */
export type ManagerWaitCase = 'load' | 'sandbox' | 'check-line' | 'branch'

/** How the scene's wait was last read. */
export type ManagerWaitReading = 'read' | 'unread'

/** How long the scene's wait has lasted. */
export type ManagerWaitAge = 'minutes' | 'hours' | 'two-days'

const NOW = 200_000_000
const MINUTE = 60_000
const PARKED_AT = 1_000

const AGES: Readonly<Record<ManagerWaitAge, number>> = {
  minutes: 4 * MINUTE,
  hours: 3 * 60 * MINUTE,
  'two-days': 48 * 60 * MINUTE,
}

type CaseFixture = Pick<ProcessManagerHold, 'dependsOn' | 'resume' | 'why'> & {
  seen: string
  unreadSeen: string
}

const CASES: Readonly<Record<ManagerWaitCase, CaseFixture>> = {
  load: {
    dependsOn: { kind: 'machine-load', below: 0.8 },
    resume: 'retry',
    why: 'Checks hit their time limit with nothing failing while 9 runs shared the machine.',
    seen: 'Load 2.10 per core',
    unreadSeen: 'Load not read',
  },
  sandbox: {
    dependsOn: { kind: 'sandbox-ready', cli: 'claude-code' },
    resume: 'retry',
    why: 'The developer’s sandbox could not start: its image is still building.',
    seen: 'Missing thefactory-sandbox/claude-code:dev',
    unreadSeen: 'Sandbox not read',
  },
  'check-line': {
    dependsOn: { kind: 'check-line-free', projectId: 'thefactory-backend' },
    resume: 'retry',
    why: 'Whole-suite checks would queue behind another run’s checks and time out.',
    seen: 'Held by “Video export”',
    unreadSeen: 'Check line not read',
  },
  branch: {
    dependsOn: {
      kind: 'branch-merged',
      projectId: 'thefactory-tools',
      branch: 'factory/fix-red-base',
      into: 'dev',
      sha: '9c3453fdeadbeef0000000000000000000000000',
    },
    resume: 'update-base',
    why: 'dev fails the same two tests; the fix is on its way in factory/fix-red-base.',
    seen: 'Not on dev yet',
    unreadSeen: 'Could not read factory/fix-red-base',
  },
}

/** Every case, as the scene's states and controls list them. */
export const MANAGER_WAIT_CASES: readonly { id: ManagerWaitCase; label: string; note: string }[] = [
  {
    id: 'load',
    label: 'Machine load',
    note: 'Checks timed out on a busy machine: it waits until the load per core is under 0.8, then retries.',
  },
  {
    id: 'sandbox',
    label: 'Sandbox ready',
    note: 'The agent’s sandbox could not start: it waits until Docker answers and every image is there.',
  },
  {
    id: 'check-line',
    label: 'Check line free',
    note: 'It waits until nothing holds the project’s line of whole-project checks.',
  },
  {
    id: 'branch',
    label: 'Branch merged',
    note: 'It waits until the fix branch, as its tip was, is merged into dev, then brings dev in.',
  },
]

export const managerWaitCase = (value: string | null | undefined): ManagerWaitCase =>
  MANAGER_WAIT_CASES.find((c) => c.id === value)?.id ?? 'load'

export const managerWaitReading = (value: string | null | undefined): ManagerWaitReading =>
  value === 'unread' ? 'unread' : 'read'

export const managerWaitAge = (value: string | null | undefined): ManagerWaitAge =>
  value === 'minutes' || value === 'two-days' ? value : 'hours'

/** A run stopped on its checks, its manager holding the stop on a condition — fake data only. */
export function managerWaitRun(
  which: ManagerWaitCase,
  reading: ManagerWaitReading = 'read',
): ProcessRun {
  const fixture = CASES[which]
  const hold: ProcessManagerHold = {
    runId: 'run-wait',
    parkedAt: PARKED_AT,
    dependsOn: fixture.dependsOn,
    resume: fixture.resume,
    why: fixture.why,
    at: NOW,
    checked:
      reading === 'unread'
        ? { state: 'unknown', seen: fixture.unreadSeen, at: NOW }
        : { state: 'waiting', seen: fixture.seen, at: NOW },
  }
  return {
    id: 'run-wait',
    projectId: 'thefactory-backend',
    scope: { kind: 'project', projectId: 'thefactory-backend' },
    title: 'Stop causes in the briefing',
    status: 'parked',
    plan: {
      definitionId: 'story-default',
      definitionScope: 'global',
      definitionVersion: 1,
      name: 'Story',
      steps: [{ id: 'checks', name: 'Checks', kind: 'check' }],
      loops: [],
      frozenAt: 0,
    },
    input: {
      manager: {
        model: { runner: 'cli', cli: 'claude-code', model: 'claude-opus-5-5' },
        autonomy: 'act',
        limits: { turns: 6, spendUsd: 3, wallClockMs: 3_600_000, questions: 3 },
      },
    },
    loopCounts: {},
    ledger: [],
    park: {
      reason: 'step-unchecked',
      stepId: 'checks',
      message: 'Checks did not pass.',
      parkedAt: PARKED_AT,
    },
    manager: { hold },
    startedAt: 0,
    updatedAt: NOW,
  } as ProcessRun
}

/** What the run's page shows of its manager while it waits, `age` after the wait began. */
export function managerWaitView(
  which: ManagerWaitCase,
  reading: ManagerWaitReading = 'read',
  age: ManagerWaitAge = 'hours',
): ProcessRunManagerView {
  return processRunManagerView(managerWaitRun(which, reading), NOW + AGES[age])
}

/** The head chip's limits on the waiting run. */
export function managerWaitBudget(which: ManagerWaitCase): ProcessManagerBudgetView {
  return processManagerBudgetView(managerWaitRun(which))
}
