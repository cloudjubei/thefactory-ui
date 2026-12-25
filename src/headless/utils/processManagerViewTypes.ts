import type {
  ProcessManagerAnswer,
  ProcessManagerAskOnceState,
  ProcessManagerMoreTries,
  ProcessManagerParkStatus,
  ProcessParkAction,
} from 'thefactory-tools/types'

/** The manager's card for a park it handed to the person. */
export interface ProcessManagerEscalationView {
  /** Why it needs the person, in words. */
  reason: string
  /** Its word on the stop in one line: which limit it used up when it handed over for its budget, else what it recommends — once asked once, what it answered. */
  line: string
  /** How long it has waited on the person, e.g. "Handed to you 3 hours ago". */
  handedOn: string
  /** What happened: the park's line, then the failing lines. */
  what: string[]
  found: string
  tried: string[]
  recommendation: string
  /** The park's answer it recommends, when it named one. */
  recommendedChoice?: ProcessParkAction
  /** Its answers are the stop's own, ranked by Overseer because it prepared none: the first is a suggestion, not its pick. */
  hostAnswers?: true
  /** Asking it once about this stop: offered when it handed the stop over for its budget, asking, or answered. */
  askOnce?: ProcessManagerAskOnceState
  /** The run whose stop it handed over — a feature's own run for a feature's stop. */
  runId: string
  /** The stop it handed over, by its `park.parkedAt`: asking it once names it, so a newer stop is never asked about. */
  parkedAt: number
  /** The answers it prepared, best first — filtered against the stop's choices where shown. */
  answers: ProcessManagerAnswer[]
  /** At a spent limit: whether more of the same would finish the work, with its evidence. */
  moreTries?: ProcessManagerMoreTries
}

/** The manager's read of a sign-off it never decides. */
export interface ProcessManagerPreReadView {
  summary: string
  items: Array<{ itemId: string; finding: string; recommendation: string }>
}

/** A wait the manager keeps on the run, as its waits section shows it. */
export interface ProcessManagerWaitRowView {
  key: string
  /** What it waits for, in a few words. */
  label: string
  /** Its newest reading, read on from its label, or that it cannot be read now. Commands stand in backticks. */
  reading?: string
  /** Its condition cannot be read now: it keeps waiting all the same. */
  unread: boolean
  /** How long it has waited, e.g. "Waiting 3h". */
  since: string
  why: string
  /** How the run goes on once it ends, e.g. "Then: retry the step". */
  then: string
  /** Set when the person chose this wait. */
  chosen?: string
}

/** Everything a run's page shows of its agent manager. */
export interface ProcessRunManagerView {
  /** The head chip: "Manager · Opus 5.5". */
  label: string
  /** The chip's callout title: "Manager · Opus 5.5 · Act". */
  title: string
  /** How far it goes and its limits, in one line. */
  detail: string
  /** What it is doing on the park the run waits at. */
  status?: { state: ProcessManagerParkStatus; text: string }
  escalation?: ProcessManagerEscalationView
  preRead?: ProcessManagerPreReadView
  /** The waits it keeps on the run, while it holds the stop. */
  waits?: ProcessManagerWaitRowView[]
}
