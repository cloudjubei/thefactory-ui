import { RUNNING_SERVER_TEXT } from 'thefactory-tools/constants'
import type {
  AwaitedWorkObservation,
  ProcessManagerHold,
  ProcessManagerStoryWait,
  ProcessRun,
  RunningServerStep,
} from 'thefactory-tools/types'
import { processManagerStoryHoldState, runningServerStepsWords } from 'thefactory-tools/utils'
import {
  processManagerBudgetView,
  processRunManagerView,
  type ProcessManagerBudgetView,
  type ProcessRunManagerView,
} from 'thefactory-ui/headless'

/** What the run's manager waits on in the scene. */
export type ManagerWaitCase =
  | 'load'
  | 'sandbox'
  | 'check-line'
  | 'branch'
  | 'story'
  | 'story-not-merged'
  | 'story-not-started'
  | 'story-not-running'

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
  /** The stopped run, when it is not one stopped on its checks. */
  run?: Pick<ProcessRun, 'projectId' | 'title'> & { step: string; stopped: string }
}

const PREREQUISITE: ProcessManagerStoryWait = {
  projectId: 'thefactory-backend',
  storyId: '5b1e0c9d-2a77-4c1e-9f00-000000000001',
  title: 'Serve the two current documents',
}

const PREREQUISITE_COMMIT = {
  sha: '1b4d576aa0000000000000000000000000000000',
  onUpstreamBase: true,
}

const SERVER_ROOT = '/work/thefactory-backend'

const STEPS_TO_RUN: RunningServerStep[] = [
  {
    kind: 'bring-in',
    words: RUNNING_SERVER_TEXT.bringIn('main', 'dev', SERVER_ROOT, SERVER_ROOT, 'main'),
  },
  { kind: 'build', words: RUNNING_SERVER_TEXT.build('npm run build', SERVER_ROOT) },
  { kind: 'restart', words: RUNNING_SERVER_TEXT.restart('npm start', SERVER_ROOT) },
]

/** A run stopped on a missing prerequisite, held until its story is delivered: as the tools read where the story stands. */
function heldOnStory(observed: AwaitedWorkObservation): CaseFixture {
  const hold = processManagerStoryHoldState([{ wait: PREREQUISITE, observed }])
  return {
    dependsOn: { kind: 'story', stories: [PREREQUISITE] },
    resume: 'resolved',
    why: 'The page reads both documents from the server, which does not serve them yet.',
    seen: 'seen' in hold ? hold.seen : '',
    unreadSeen: 'Story not read',
    run: {
      projectId: 'thefactory-knowledge',
      title: 'Show the current documents',
      step: 'Developer',
      stopped: 'The developer needs a route the server does not have.',
    },
  }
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
  story: heldOnStory({ story: { status: 'in_progress', features: [] } }),
  'story-not-merged': heldOnStory({
    story: { status: 'done', features: [] },
    commit: { ...PREREQUISITE_COMMIT, onUpstreamBase: false },
  }),
  'story-not-started': heldOnStory({ story: { status: 'pending', features: [] } }),
  'story-not-running': heldOnStory({
    story: { status: 'done', features: [] },
    commit: PREREQUISITE_COMMIT,
    running: { running: false, detail: runningServerStepsWords(STEPS_TO_RUN) },
  }),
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
  {
    id: 'story',
    label: 'Prerequisite story',
    note: 'A feature run stopped on a missing prerequisite: it waits until that story is delivered, then tells the agent it is resolved.',
  },
  {
    id: 'story-not-merged',
    label: 'Prerequisite done, not merged',
    note: 'The story is done and its work is not merged yet: still waiting.',
  },
  {
    id: 'story-not-started',
    label: 'Prerequisite not started',
    note: 'Nobody works on the story yet: still waiting.',
  },
  {
    id: 'story-not-running',
    label: 'Prerequisite not running here',
    note: 'The story is merged, and this server still runs older code: it waits until the server runs it, and says the steps in order.',
  },
]

export const managerWaitCase = (value: string | null | undefined): ManagerWaitCase =>
  MANAGER_WAIT_CASES.find((c) => c.id === value)?.id ?? 'load'

export const managerWaitReading = (value: string | null | undefined): ManagerWaitReading =>
  value === 'unread' ? 'unread' : 'read'

export const managerWaitAge = (value: string | null | undefined): ManagerWaitAge =>
  value === 'minutes' || value === 'two-days' ? value : 'hours'

/** A stopped run, its manager holding the stop until something is done — fake data only. */
export function managerWaitRun(
  which: ManagerWaitCase,
  reading: ManagerWaitReading = 'read',
): ProcessRun {
  const fixture = CASES[which]
  const projectId = fixture.run?.projectId ?? 'thefactory-backend'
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
    projectId,
    scope: { kind: 'project', projectId },
    title: fixture.run?.title ?? 'Stop causes in the briefing',
    status: 'parked',
    plan: {
      definitionId: 'story-default',
      definitionScope: 'global',
      definitionVersion: 1,
      name: 'Story',
      steps: fixture.run
        ? [{ id: 'develop', name: fixture.run.step, kind: 'agent' }]
        : [{ id: 'checks', name: 'Checks', kind: 'check' }],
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
    park: fixture.run
      ? {
          reason: 'step-waiting',
          stepId: 'develop',
          message: fixture.run.stopped,
          parkedAt: PARKED_AT,
        }
      : {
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
