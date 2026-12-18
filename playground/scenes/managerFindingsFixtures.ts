import type { ProcessManagerFinding, ProcessRun } from 'thefactory-tools/types'
import {
  processManagerBudgetView,
  processRunManagerView,
  stopFindingOfManager,
  stopFindingOfPlan,
  type StopFindingView,
} from 'thefactory-ui/headless'

/** Which finding a stop's card shows. */
export type StopFindingCase = 'act' | 'ask' | 'already-built' | 'plan'

const ACT: ProcessManagerFinding = {
  kind: 'act',
  did: 'Brought main in and retried Checks',
  why: 'main moved 3 commits since the checks ran; the failing test was fixed there in 7a55550.',
  at: 1,
}

const ASK: ProcessManagerFinding = {
  kind: 'ask',
  question: 'The credits ran out mid-step. Retry Implement on the fallback model?',
  readyAnswer: 'Retry on Sonnet 5.5',
  options: ['Retry on Sonnet 5.5', 'Wait for credits'],
  recommendation:
    'Claude Code answered 402 on attempt 2; the fallback model is set for this run and the step’s handover is clean.',
  evidence: [
    { kind: 'step', ref: 'implement', label: 'Implement, attempt 2' },
    { kind: 'log', ref: 'cli-run 41f0', label: '402 Payment Required' },
  ],
  at: 1,
}

const BUILT: ProcessManagerFinding = {
  kind: 'already-built',
  evidence: [
    { kind: 'commit', ref: '3ebadba8', label: 'dev @ 3ebadba8' },
    { kind: 'file', ref: 'src/chat/images.ts' },
    { kind: 'feature', ref: 'f2', label: 'Feature f2' },
  ],
  dropSuggestion: 'Drop feature f2: the image contract shipped on dev in 3ebadba8, with tests.',
  at: 1,
}

const PLAN = {
  summary: 'Shipped on dev in 4f2a1c0: src/cliAgentRunner/cliImages.ts sends images to each CLI.',
  why: 'The planner flagged it already built:\n- feat2: Shipped on dev in 4f2a1c0.\n- The story: docs/CLI_IMAGES.md describes it.',
}

export const STOP_FINDING_CASES: readonly { id: StopFindingCase; label: string; note: string }[] = [
  {
    id: 'act',
    label: 'The manager acted',
    note: '“Did” in green: what the run’s manager did on the stop, why behind Why.',
  },
  {
    id: 'ask',
    label: 'The manager asks',
    note: '“Asks” in purple: its question, its ready answer boxed, the other answers after “Or”, the step and log it points at, and why behind Why.',
  },
  {
    id: 'already-built',
    label: 'Already built (manager)',
    note: '“Already built” in orange: what to drop, and the commit, file and feature it points at.',
  },
  {
    id: 'plan',
    label: 'Already built (plan)',
    note: 'The plan at its gate shows the work built, read with no agent: “Already built” with its line, the planner’s flags behind Why.',
  },
]

export const stopFindingCase = (value: string | null | undefined): StopFindingCase =>
  STOP_FINDING_CASES.find((c) => c.id === value)?.id ?? 'ask'

/** The card's view for a case. */
export function stopFindingOf(which: StopFindingCase): StopFindingView {
  if (which === 'plan') return stopFindingOfPlan(PLAN)
  return stopFindingOfManager(which === 'act' ? ACT : which === 'ask' ? ASK : BUILT)
}

/** A run waiting at its sign-off, its manager on act within limits on Opus 5.5. */
export const HEAD_RUN: ProcessRun = {
  id: 'run-head',
  projectId: 'thefactory-tools',
  scope: { kind: 'project', projectId: 'thefactory-tools' },
  title: 'Video export',
  status: 'parked',
  plan: {
    definitionId: 'story-default',
    definitionScope: 'global',
    definitionVersion: 1,
    name: 'Story',
    steps: [{ id: 'sign-off', name: 'Sign-off', kind: 'gate' }],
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
  park: { reason: 'gate', stepId: 'sign-off', message: 'Sign off?', parkedAt: 1 },
  startedAt: 0,
  updatedAt: 1,
} as ProcessRun

/** The head chip's view of {@link HEAD_RUN}. */
export const headManagerView = () => processRunManagerView(HEAD_RUN, 1)

/** The head chip's limits on {@link HEAD_RUN}. */
export const headManagerBudget = () => processManagerBudgetView(HEAD_RUN)
