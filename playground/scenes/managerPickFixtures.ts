import { DEFAULT_PROCESS_MANAGER_LIMITS } from 'thefactory-tools/constants'
import type { ProcessParkChoice, ProcessRetryOffer, ProcessRun } from 'thefactory-tools/types'
import { processRunParkChoices } from 'thefactory-tools/utils'
import {
  isResumeParkChoice,
  processAnswerNoteReach,
  processAnswerPendingLine,
  processManagerHandedOverLine,
  processParkAnswersView,
  type ParkAnswerHolds,
  type ParkAnswersView,
  type ProcessAnswerInFlight,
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

/** A code review that could not check anything: its stop offers two ways to accept. */
const CODE_REVIEW_STOP: ManagerPickStop = {
  step: 'Code review',
  message: 'Code review could not check anything, so nothing was proven.',
  choices: [
    {
      choice: 'recapture',
      label: 'Capture the proof again',
      detail: 'Captures the proof again, then reviews it.',
      primary: true,
    },
    { choice: 'retry', label: 'Try again', detail: 'Runs the code review again.' },
    {
      choice: 'continue',
      label: 'Accept without filing the follow-ups',
      detail: 'Goes on to the report and sign-off, which say what is still open.',
    },
    {
      choice: 'accept-with-follow-ups',
      label: 'Accept with follow-ups filed',
      detail: 'Files each open finding as a follow-up, then goes on.',
    },
    { choice: 'abandon', label: 'Stop here', detail: 'Ends the run.' },
    { choice: 'close-unmerged', label: 'Close without merging', detail: 'Ends it, not merged.' },
  ],
}

const REWORDED = card({
  reason: 'A choice only you can make',
  line: 'Go on, with the orders chart still to be shown.',
  found: 'The captures show an empty chart; the change is only visible with orders in it.',
  recommendation: 'Go on, with the orders chart still to be shown.',
  recommendedChoice: 'continue',
  answers: [
    {
      choice: 'continue',
      label: 'Go on with the chart still unshown',
      why: 'Another review of the same captures finds the same gap.',
    },
    { choice: 'recapture', label: 'Capture it with sample orders' },
    { choice: 'accept-with-follow-ups', label: 'Go on and list the loose ends' },
  ],
})

/** An answer with words of its own: the stop's own accept stays beside it. */
const REWORDED_NOTE = card({
  ...REWORDED,
  answers: [
    {
      choice: 'continue',
      label: 'Go on with the chart still unshown',
      note: 'Say in the report that the chart with orders is still to be shown.',
    },
    ...REWORDED.answers.slice(1),
  ],
})

/** The manager's own name for the retry twice: once with a note, once without. */
const REWORDED_TWICE = card({
  ...REWORDED,
  recommendedChoice: 'retry',
  answers: [
    {
      choice: 'retry',
      label: 'Capture it with sample orders',
      note: 'Add three sample orders before you capture.',
      why: 'The last attempt captured the empty page.',
    },
    { choice: 'retry', label: 'Capture it with sample orders' },
  ],
})

/** The manager's retry keeps the stop's own name and carries a note. */
const SAME_NAME_NOTE = card({
  ...REWORDED,
  recommendedChoice: 'retry',
  answers: [
    {
      choice: 'retry',
      note: 'Open the orders page before you capture.',
      why: 'The last attempt captured the empty page.',
    },
  ],
})

/** The stop a case is drawn on, when it is not the turn-limit one. */
export interface ManagerPickStop {
  step: string
  message: string
  choices: ProcessParkChoice[]
}

/** One state of the stop card: the manager's line and the answers under it. */
export interface ManagerPickCase {
  id: string
  title: string
  description: string
  manager: ProcessManagerEscalationView
  holds?: ParkAnswerHolds
  stop?: ManagerPickStop
  /** The answer pressed as it opens, by its button's words. */
  press?: string
  /** The answer on its way. */
  answering?: Pick<ProcessAnswerInFlight, 'choice'>
}

/** How trying the stopped step again starts, beside its button. */
export const MANAGER_PICK_RETRY: ProcessRetryOffer = {
  canContinue: true,
  defaultMode: 'fresh',
  reason: 'Its last attempt ran to the end, so a clean agent takes a fresh look.',
}

/** The step a case's run stopped at, and what its card says of it. */
export function managerPickStopped({ stop, answering }: ManagerPickCase): {
  step: string
  message: string
} {
  return {
    step: stop?.step ?? 'Implement',
    message: answering
      ? processAnswerPendingLine(answering, MANAGER_PICK_RUN)
      : (stop?.message ?? MANAGER_PICK_RUN.park!.message),
  }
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
      'Its pick is accepting, which is held while checks fail: it stays first, disabled with its reason and tagged “Manager’s pick”; the next answer is the main button.',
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
  {
    id: 'reworded-answers',
    title: 'Reworded answers: what the stop calls each',
    description:
      'The manager named three answers in its own words: under each stands what the stop calls it. One press sends the one pressed. Each choice is listed once, so one answer accepts without filing follow-ups.',
    manager: REWORDED,
    stop: CODE_REVIEW_STOP,
  },
  {
    id: 'reworded-with-note',
    title: 'Reworded answer with a note: the stop’s own stays',
    description:
      'The manager’s accept carries words, so its button has an arrow and pressing it opens them; the others send at once and have none. The stop’s own accept, which sends no words, stays under it.',
    manager: REWORDED_NOTE,
    stop: CODE_REVIEW_STOP,
  },
  {
    id: 'words-open',
    title: 'An answer’s words, opened',
    description:
      'The answer with the arrow was pressed: its words opened in the same row with Send and Edit first, and the arrow turned down. Nothing is sent yet.',
    manager: REWORDED_NOTE,
    stop: CODE_REVIEW_STOP,
    press: REWORDED.answers[0]!.label!,
  },
  {
    id: 'same-name-with-note',
    title: 'Two answers of one name: without the note',
    description:
      'The manager’s “Try again” carries a note and the stop’s own does not: the stop’s own says “Without the note”.',
    manager: SAME_NAME_NOTE,
    stop: CODE_REVIEW_STOP,
  },
  {
    id: 'reworded-twice',
    title: 'One reworded answer, with and without a note',
    description:
      'The manager offers the same retry with a note and without: the second shows both what the stop calls it and “Without the note”.',
    manager: REWORDED_TWICE,
    stop: CODE_REVIEW_STOP,
  },
  {
    id: 'answer-on-its-way',
    title: 'An answer pressed, on its way',
    description:
      '“Go on and list the loose ends” was pressed: the card names what is on its way, that button shows the spinner, and nothing else can be sent.',
    manager: REWORDED,
    stop: CODE_REVIEW_STOP,
    answering: { choice: 'accept-with-follow-ups' },
  },
]

export function managerPickCase(id: string | null): ManagerPickCase {
  return MANAGER_PICK_CASES.find((c) => c.id === id) ?? MANAGER_PICK_CASES[0]!
}

/** The stop's answers as the card lays them out for a case. */
export function managerPickAnswers(which: ManagerPickCase): ParkAnswersView {
  return processParkAnswersView(
    which.stop?.choices ?? MANAGER_PICK_CHOICES,
    which.manager,
    which.holds,
    processAnswerNoteReach(MANAGER_PICK_RUN),
  )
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
