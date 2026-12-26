import type { ProcessPlan, ProcessRun } from 'thefactory-tools/types'
import { processRunParkChoices } from 'thefactory-tools/utils'
import {
  SUPERVISOR_CAUSE_COPY,
  processParkAnswersView,
  stopFindingOfManager,
  supervisorCauseAsks,
  type CauseAnswered,
  type CauseCard,
  type ParkAnswersView,
  type ProcessManagerEscalationView,
  type RunCauseGroupView,
  type ScopeCauseAsk,
  type ScopeStop,
  type SupervisorAskView,
  type SupervisorCauseAskView,
} from 'thefactory-ui/headless'
import {
  causeCardsShown,
  NO_CAUSE_ANSWERS,
  withCauseAnswer,
  withCauseReplies,
} from '../../src/headless/utils/causeAnswer'

/** The moment every state is read at. */
export const CAUSE_NOW = Date.parse('2026-12-22T02:35:00Z')

const SCOPE = { kind: 'project' as const, projectId: 'thefactory-tools' }
const QUESTION_LOOKING =
  'The Antigravity sandbox image is missing. Wait while the manager finds out why, or try again now?'
const QUESTION_FOUND = 'The nightly cleanup removed the Antigravity image. Rebuild it, then retry?'

const RUNS = [
  { id: 'run-queue', title: 'Queue panel for a project, a group and the Overseer', step: 'Checks' },
  { id: 'run-flaky', title: 'Retry a flaky check once', step: 'Implement' },
  { id: 'run-durations', title: 'Report each check’s duration', step: 'Verify' },
]

const stops: ScopeStop[] = RUNS.map(
  (r, i) =>
    ({
      runId: r.id,
      rootRunId: r.id,
      parkedAt: CAUSE_NOW - (17 - i * 3) * 60_000,
      reason: 'step-errored',
      stepId: r.step.toLowerCase(),
      stepName: r.step,
      detail: QUESTION_LOOKING,
      signature: 's',
      managerHandling: i > 0,
      scope: SCOPE,
      projectId: 'thefactory-tools',
      title: r.title,
      asks: [],
      manager: { handling: i > 0, escalated: false },
      causeKey: 'missing-sandbox-image\nantigravity',
    }) as ScopeStop,
)

const cause = (found: boolean): ScopeCauseAsk =>
  ({
    key: 'missing-sandbox-image\nantigravity',
    kind: 'missing-sandbox-image',
    detail: 'Antigravity sandbox image missing',
    projectId: 'thefactory-tools',
    leadRunId: 'run-queue',
    leadRootRunId: 'run-queue',
    runIds: RUNS.map((r) => r.id),
    investigation: found
      ? { state: 'found', startedAt: CAUSE_NOW - 12 * 60_000, endedAt: CAUSE_NOW - 6 * 60_000 }
      : { state: 'looking', startedAt: CAUSE_NOW - 4 * 60_000 },
    fault: {
      key: 'missing-sandbox-image-antigravity',
      text: 'Antigravity sandbox image missing',
      seen: 3,
    },
    spentUsd: found ? 0.31 : 0.18,
    budgetUsd: 1,
    answers: [
      { choice: 'retry', label: 'Try again' },
      { choice: 'abandon', label: 'Stop here' },
    ],
  }) as ScopeCauseAsk

const FOUND_ASK: SupervisorAskView = {
  key: `run-queue:${stops[0]!.parkedAt}`,
  runId: 'run-queue',
  parkedAt: stops[0]!.parkedAt,
  rootRunId: 'run-queue',
  scope: SCOPE,
  scopeLabel: 'thefactory-tools',
  title: RUNS[0]!.title,
  where: 'Checks',
  question: QUESTION_FOUND,
  answers: [
    {
      choice: 'retry',
      label: 'Rebuild the image, then try again',
      recommended: true,
      pickBy: 'manager',
    },
    { choice: 'continue', label: 'Accept and carry on', recommended: false },
    { choice: 'abandon', label: 'Stop here', recommended: false },
  ],
  toolAsks: 0,
  finding: stopFindingOfManager({
    kind: 'ask',
    question: QUESTION_FOUND,
    readyAnswer: 'Rebuild the image, then try again',
    options: ['Rebuild the image, then try again', 'Accept and carry on'],
    recommendation:
      'The cleanup at 02:10 removed antigravity:latest, unused for 7 days; all three runs failed on it at 02:14–02:31.',
    evidence: [
      {
        kind: 'log',
        ref: 'backend.log 02:14–02:31',
        label: 'sandbox: image not found',
        lines: [
          'docker: image antigravity:latest not found',
          'The same line in all 3 runs’ Checks, Implement and Verify',
        ],
      },
      {
        kind: 'log',
        ref: 'backend.log 02:10',
        label: 'cleanup 02:10',
        lines: ['image cleanup: removed antigravity:latest (unused 7 days)'],
      },
      {
        kind: 'url',
        ref: 'memory/fault/missing-sandbox-image-antigravity',
        label: 'memory: known fault',
        lines: [
          'Antigravity sandbox image missing',
          'Filed once in this project’s memory · seen 3 times',
        ],
      },
    ],
    at: CAUSE_NOW - 6 * 60_000,
  }),
}

/** The card for three runs stopped on the missing Antigravity image: while the manager looks, or once it found why. */
export function causeAskOf(found: boolean): SupervisorCauseAskView {
  return supervisorCauseAsks([cause(found)], stops, found ? [FOUND_ASK] : [])[0]!
}

const RUN_PLAN: ProcessPlan = {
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
}

/** The lead run, stopped on the cause, as its own page shows it. */
export const CAUSE_LEAD_RUN: ProcessRun = {
  id: 'run-queue',
  projectId: 'thefactory-tools',
  scope: SCOPE,
  title: RUNS[0]!.title,
  status: 'parked',
  loopCounts: {},
  startedAt: 0,
  updatedAt: 1,
  input: {},
  plan: RUN_PLAN,
  ledger: [],
  park: {
    reason: 'step-errored',
    stepId: 'checks',
    message: 'Checks did not complete: docker: image antigravity:latest not found.',
    parkedAt: stops[0]!.parkedAt,
  },
}

/** The manager's card on the lead run once it found why. */
export const CAUSE_LEAD_MANAGER: ProcessManagerEscalationView = {
  reason: 'It needs something the run cannot give',
  line: 'Rebuild the image, then try again',
  handedOn: 'Handed to you 6 minutes ago',
  what: [],
  found: FOUND_ASK.finding!.detail ?? '',
  tried: [],
  recommendation: 'Rebuild the image, then try again',
  recommendedChoice: 'retry',
  runId: 'run-queue',
  parkedAt: stops[0]!.parkedAt,
  answers: [
    {
      choice: 'retry',
      label: 'Rebuild the image, then try again',
      note: 'The image is built again; carry on from your last commit.',
    },
  ],
}

/** The lead run's stop on its page: the fault, and the two runs waiting with it. */
export const CAUSE_RUN_GROUP: RunCauseGroupView = {
  key: 'missing-sandbox-image\nantigravity',
  count: 3,
  waitingLine: SUPERVISOR_CAUSE_COPY.waitingWith(2),
  fault: {
    text: 'Antigravity sandbox image missing',
    seen: 3,
    line: SUPERVISOR_CAUSE_COPY.filedProject,
  },
  others: stops
    .slice(1)
    .map(({ runId, parkedAt, title, scope }) => ({ runId, parkedAt, title, scope })),
}

/** The lead stop's answers as its card lays them out. */
export function causeLeadAnswers(): ParkAnswersView {
  return processParkAnswersView(processRunParkChoices(CAUSE_LEAD_RUN), CAUSE_LEAD_MANAGER)
}

/** The finding the lead run's card leads with. */
export const causeLeadFinding = () => FOUND_ASK.finding!

/** Each state the grouped-ask scene shows, by its id. */
export const CAUSE_ASK_STATES = [
  'looking',
  'found',
  'runs-open',
  'split',
  'answered',
  'one-run',
  'missed',
  'missed-on-page',
  'missed-not-sent',
  'asked-again',
  'answered-alone',
] as const

/** The answer the answered state presses. */
export const CAUSE_ASK_PRESSED = SUPERVISOR_CAUSE_COPY.forAll(
  'Rebuild the image, then try again',
  3,
)

/** The answer the answered-alone state presses on the first run's own ask. */
export const CAUSE_ASK_PRESSED_ALONE = 'Accept and carry on'

/** An answer for all three that the last run had moved on from, as its card says it. */
export const CAUSE_MISSED: CauseAnswered = {
  label: 'Rebuild the image, then try again',
  taken: 2,
  missed: [{ runId: RUNS[2]!.id, title: RUNS[2]!.title, scope: SCOPE, why: 'moved-on' }],
}

/** The cards once an answer for all three reached only the first run: the answer as it went, and the two asked again. */
export const CAUSE_ASKED_AGAIN: readonly CauseCard[] = (() => {
  const cause = causeAskOf(true)
  const { sent, id } = withCauseAnswer(NO_CAUSE_ANSWERS, cause, 'Rebuild the image, then try again')
  const replies = Object.fromEntries(
    cause.runs.map((run, at) => [run.ask.key, at === 0 ? ('taken' as const) : ('failed' as const)]),
  )
  return causeCardsShown([cause], withCauseReplies(sent, id, replies, true))
})()
