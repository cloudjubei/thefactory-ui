import { DEFAULT_PROCESS_MANAGER_LIMITS } from 'thefactory-tools/constants'
import type { ProcessParkChoice, ProcessRun } from 'thefactory-tools/types'
import { processRunParkChoices } from 'thefactory-tools/utils'
import {
  isResumeParkChoice,
  processManagerHandedOverLine,
  processParkAnswersView,
  type ParkAnswerHolds,
  type ParkAnswersView,
  type ProcessManagerEscalationView,
  type SupervisorAskView,
} from 'thefactory-ui/headless'

/** A developer step that used its 50 turns before the export tests passed: a turn-limit stop. */
export const MANAGER_PICK_RUN: ProcessRun = {
  id: 'run-export-csv',
  projectId: 'thefactory-tools',
  scope: { kind: 'project', projectId: 'thefactory-tools' },
  title: 'Export the board as CSV',
  status: 'parked',
  loopCounts: {},
  startedAt: 0,
  updatedAt: 0,
  input: {},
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
  park: {
    reason: 'turn-limit',
    stepId: 'implement',
    message: 'The developer step used its 50 turns before the export tests passed.',
    parkedAt: 5,
  },
}

/** The stop's answers: raising the limit, accepting it as it is, stopping. */
export const MANAGER_PICK_CHOICES: ProcessParkChoice[] =
  processRunParkChoices(MANAGER_PICK_RUN).filter(isResumeParkChoice)

const raise = MANAGER_PICK_CHOICES.find((c) => c.choice === 'retry')!
const accept = MANAGER_PICK_CHOICES.find((c) => c.choice === 'continue')!

/** Accepting is held on the sign-off while checks fail on the step. */
const HELD: ParkAnswerHolds = { continue: 'Held: 2 checks still fail on this step.' }

const HANDED_OVER_LINE = processManagerHandedOverLine('questions', DEFAULT_PROCESS_MANAGER_LIMITS)

const card = (
  over: Partial<ProcessManagerEscalationView> &
    Pick<ProcessManagerEscalationView, 'recommendation' | 'answers'>,
): ProcessManagerEscalationView => ({
  reason: 'Its limits ran out',
  line: HANDED_OVER_LINE,
  handedOn: 'Handed to you 12 minutes ago',
  what: [],
  found: 'The manager asked its 5 of 5 questions for this run, so this stop is yours.',
  tried: [],
  runId: MANAGER_PICK_RUN.id,
  parkedAt: MANAGER_PICK_RUN.park!.parkedAt,
  ...over,
})

/** The budget hand-over: Overseer ranked the stop's own answers, so its first is only a suggestion. */
const HANDED_OVER = card({
  recommendation: 'Answer this stop yourself, or raise the manager’s limits for runs like it.',
  hostAnswers: true,
  answers: [
    { choice: 'retry', label: raise.label },
    { choice: 'continue', label: accept.label },
  ],
  askOnce: 'offered',
})

/** The manager's one turn, asked once: it picks raising the limit. */
const ANSWERED_RAISE = card({
  found:
    'It finished the export and three of its four tests; it ran out partway through the date-format test.',
  recommendation: 'Raise its limit and have it carry on from where it stopped.',
  recommendedChoice: 'retry',
  answers: [
    {
      choice: 'retry',
      label: raise.label,
      turnLimit: { limitTurns: true, maxTurns: 80 },
      why: 'One test was left when it ran out.',
    },
    { choice: 'continue', why: 'Only if the date-format test can come later.' },
  ],
  askOnce: 'answered',
})

/** The manager's one turn, asked once: it picks accepting, which is held. */
const ANSWERED_ACCEPT = card({
  found: 'The export works by hand; the two failing checks are the flaky timezone tests on main.',
  recommendation: 'Accept it as it is: it judged the build close enough to review.',
  recommendedChoice: 'continue',
  answers: [
    { choice: 'continue', why: 'The two failing checks fail on main too.' },
    { choice: 'retry', label: raise.label },
  ],
  askOnce: 'answered',
})

/** The manager's one turn, asked once: its pick is no answer the stop offers. */
const ANSWERED_TEXT = card({
  found: 'The step does two things at once; each half fits in its turns alone.',
  recommendation: 'Split the step: finish the export first, then the tests.',
  recommendedChoice: 'split-follow-up',
  answers: [],
  askOnce: 'answered',
})

/** A stop the manager left undecided: Overseer ranked its answers, nothing to ask it once. */
const UNDECIDED = card({
  reason: 'Its turn ended without an answer',
  line: 'Its turn ended without an answer; here are the stop’s own answers.',
  found: 'The manager’s turn ended before it answered the stop.',
  recommendation: 'Its turn ended without an answer; here are the stop’s own answers.',
  hostAnswers: true,
  answers: [
    { choice: 'continue', label: accept.label },
    { choice: 'retry', label: raise.label },
  ],
})

/** One state of the stop card: the manager's line and the answers under it. */
export interface ManagerPickCase {
  id: string
  title: string
  description: string
  manager: ProcessManagerEscalationView
  holds?: ParkAnswerHolds
}

export const MANAGER_PICK_CASES: readonly ManagerPickCase[] = [
  {
    id: 'before',
    title: 'Handed to you: ask it once',
    description:
      'The manager used its 5 questions, so Overseer handed the stop over and ranked its answers itself: its top answer is tagged “Suggested” (dashed, grey), not the manager’s pick. The manager line offers “Ask it once”.',
    manager: HANDED_OVER,
  },
  {
    id: 'asking',
    title: 'Asking the manager once',
    description:
      'Right after the click the line says it is asking the manager about this stop; the answers stay as they were and can still be taken.',
    manager: { ...HANDED_OVER, askOnce: 'asking' },
  },
  {
    id: 'answered-manager-pick',
    title: 'Answered: the manager’s pick leads',
    description:
      'Its one turn picked raising the limit: that answer leads, tagged “Manager’s pick”. The line says it answered once and its limits are unchanged.',
    manager: ANSWERED_RAISE,
  },
  {
    id: 'answered-held-pick',
    title: 'Answered: the manager’s pick is held',
    description:
      'Its pick is accepting, which is held while checks fail: it stays under “Or:”, disabled with its reason, and still tagged “Manager’s pick”.',
    manager: ANSWERED_ACCEPT,
    holds: HELD,
  },
  {
    id: 'free-text-pick',
    title: 'Answered: a pick no answer carries',
    description:
      'Its pick is no answer the stop offers, so it shows as one line above the answers: “Manager’s pick: …”.',
    manager: ANSWERED_TEXT,
  },
  {
    id: 'suggested-only',
    title: 'Suggested, with nothing to ask',
    description:
      'The manager’s turn ended without an answer and Overseer ranked the answers: its top one is “Suggested”. It was not handed over for the manager’s limits, so there is no “Ask it once”.',
    manager: UNDECIDED,
  },
]

export function managerPickCase(id: string | null): ManagerPickCase {
  return MANAGER_PICK_CASES.find((c) => c.id === id) ?? MANAGER_PICK_CASES[0]!
}

/** The stop's answers as the card lays them out for a case. */
export function managerPickAnswers(which: ManagerPickCase, selected?: string): ParkAnswersView {
  return processParkAnswersView(MANAGER_PICK_CHOICES, which.manager, selected, which.holds)
}

const ask = (over: Partial<SupervisorAskView> & Pick<SupervisorAskView, 'key' | 'answers'>) =>
  ({
    runId: MANAGER_PICK_RUN.id,
    parkedAt: 5,
    rootRunId: MANAGER_PICK_RUN.id,
    scope: { kind: 'project', projectId: 'thefactory-tools' },
    scopeLabel: 'thefactory-tools',
    title: MANAGER_PICK_RUN.title,
    where: 'Implement',
    question: 'The developer step used its 50 turns before the export tests passed.',
    toolAsks: 0,
    ...over,
  }) satisfies SupervisorAskView

/** The supervisor's asks on the same stop: the manager's pick, and Overseer's suggestion beside a pick in the manager's words. */
export const MANAGER_PICK_SUPERVISOR_ASKS: readonly SupervisorAskView[] = [
  ask({
    key: 'manager',
    answers: [
      { choice: 'retry', label: raise.label, recommended: true, pickBy: 'manager' },
      { choice: 'continue', label: accept.label, recommended: false },
    ],
  }),
  ask({
    key: 'suggested',
    managerPick: 'Split the step: finish the export first, then the tests.',
    answers: [
      { choice: 'continue', label: accept.label, recommended: true, pickBy: 'host' },
      { choice: 'retry', label: raise.label, recommended: false },
    ],
  }),
]
