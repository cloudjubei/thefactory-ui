import type {
  GetProjectSupervisorResponse,
  ListStopsResponse,
} from '../../headless/api/generated/types.gen'
import { FAKE_PROCESS_RUNS } from './processRuns'
import { FAKE_PROJECT_ID } from './projects'
import { FAKE_AT_MS } from './stamps'
import { EMPTY_STORY } from './stories'
import { FAKE_QUEUE_NEXT } from './workQueue'

type FakeStop = ListStopsResponse['stops'][number]
type FakeAction = GetProjectSupervisorResponse['actions'][number]

const MINUTE = 60_000

const runOf = (runId: string) => FAKE_PROCESS_RUNS.find((run) => run.id === runId)!

/** The full-auto answer every fresh fake server holds, to undo. */
export const FAKE_SUPERVISOR_FULL_AUTO_ID = 'fake-act-full-auto'

/** What every scope's supervisor did, oldest first, as a fresh fake server holds it. */
export const FAKE_SUPERVISOR_ACTIONS: readonly FakeAction[] = [
  {
    id: 'fake-act-retry',
    at: FAKE_AT_MS - 52 * MINUTE,
    kind: 'answered',
    what: 'Retried Checks on “Sign-in redirect”',
    runId: 'run-web-parked',
    projectId: 'thefactory-overseer-web',
    choice: 'retry',
    result: 'Checks passed on the retry: the failure was a flaky test.',
  },
  {
    id: 'fake-act-start',
    at: FAKE_AT_MS - 30 * MINUTE,
    kind: 'started',
    what: `Started “${EMPTY_STORY.title}”`,
    projectId: FAKE_PROJECT_ID,
    entry: FAKE_QUEUE_NEXT,
    result: 'The run started with planning.',
  },
  {
    id: 'fake-act-woke-manager',
    at: FAKE_AT_MS - 8 * MINUTE,
    kind: 'woke-manager',
    what: 'Woke the manager of “Sign-in redirect”: this stop needs judgement.',
    runId: 'run-web-parked',
    projectId: 'thefactory-overseer-web',
  },
  {
    id: FAKE_SUPERVISOR_FULL_AUTO_ID,
    at: FAKE_AT_MS - 4 * MINUTE,
    kind: 'full-auto',
    what: 'Full auto answered “Sign-in redirect” with Decline: the live check would prove nothing',
    runId: 'run-web-parked',
    rootRunId: 'run-web-parked',
    projectId: 'thefactory-overseer-web',
    choice: 'decline',
    fullAuto: {
      stopKind: 'permission',
      decision: 'act',
      answer: {
        choice: 'decline',
        note: 'SIGN_IN_TOKEN is unset here, so every live test would skip.',
      },
      why: 'The live check would prove nothing: its token is unset.',
      evidence: ['SIGN_IN_TOKEN: unset', 'proof plan: unit tests'],
      checks: [
        { trigger: 'security', fired: false, rule: 'clean', evidence: [] },
        { trigger: 'contract', fired: false, rule: 'clean', evidence: [] },
        { trigger: 'expectation', fired: false, rule: 'clean', evidence: [] },
        { trigger: 'destructive', fired: false, rule: 'clean', evidence: [] },
        { trigger: 'dependency', fired: false, rule: 'clean', evidence: [] },
        { trigger: 'cost', fired: false, rule: 'clean', evidence: [] },
      ],
      targetKey: 'run-web-parked:permission:decline',
    },
  },
]

type FakeStopPark = Pick<
  FakeStop,
  | 'parkedAt'
  | 'reason'
  | 'stepId'
  | 'stepName'
  | 'detail'
  | 'forPerson'
  | 'managerAsked'
  | 'managerFinding'
>

const stopOf = (runId: string, stop: FakeStopPark): FakeStop => {
  const run = runOf(runId)
  return {
    runId,
    rootRunId: runId,
    scope: run.scope,
    ...(run.projectId ? { projectId: run.projectId } : {}),
    title: run.title ?? runId,
    signature: `fake-${runId}`,
    managerHandling: false,
    asks: [],
    manager: { handling: false, escalated: true },
    ...stop,
  }
}

/** The stops the supervisors hand to the person, each with its answers ready, as a fresh fake server holds them. */
export const FAKE_SUPERVISOR_STOPS: readonly FakeStop[] = [
  stopOf('run-web-parked', {
    parkedAt: FAKE_AT_MS - 6 * MINUTE,
    reason: 'step-failed',
    stepId: 'checks',
    stepName: 'Checks',
    detail: 'main fails its own checks.',
    managerAsked: true,
    managerFinding: {
      kind: 'ask',
      question: 'main fails its own checks before this run’s change. Fix main first, or carry on?',
      readyAnswer: 'Fix main first',
      options: ['Fix main first', 'Carry on'],
      recommendation: 'The same two tests fail on main at 3ebadba8; carrying on hides the break.',
      evidence: [
        { kind: 'commit', ref: '3ebadba8', label: 'main @ 3ebadba8' },
        { kind: 'step', ref: 'checks', label: 'Checks, attempt 2' },
      ],
      at: FAKE_AT_MS - 5 * MINUTE,
    },
    forPerson: {
      question: 'main fails its own checks before this run’s change. Fix main first, or carry on?',
      recommended: {
        choice: 'retry',
        label: 'Fix main first',
        note: 'A base-fix run, then this run re-checks',
      },
      recommendedBy: 'host',
      options: [
        {
          choice: 'retry',
          label: 'Fix main first',
          note: 'A base-fix run, then this run re-checks',
        },
        { choice: 'continue', label: 'Carry on', note: 'Accept the break as known' },
      ],
    },
  }),
  stopOf('run-mobile-sign-off', {
    parkedAt: FAKE_AT_MS - 2 * MINUTE,
    reason: 'gate',
    stepId: 'sign-off',
    stepName: 'Sign-off',
    detail: 'The sign-off diff adds a proof file.',
    forPerson: {
      question: 'The diff adds src/proof/fakeTimeline.ts, a proof file. Send it back to drop it?',
      recommended: {
        choice: 'request-changes',
        label: 'Send it back',
        note: 'Drop the proof file',
      },
      recommendedBy: 'host',
      options: [
        { choice: 'request-changes', label: 'Send it back', note: 'Drop the proof file' },
        { choice: 'approve', label: 'Approve as it is' },
      ],
    },
  }),
]
