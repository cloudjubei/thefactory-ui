import type {
  GoalLoopAnswer,
  GoalLoopView,
  GoalLostTest,
  GoalRoundStepName,
  GoalRoundView,
  GoalSummary,
} from 'thefactory-tools/types'
import type {
  GitDiffSummary,
  RaiseGoalLoopBudgetData,
  SignOffGoalLoopData,
  StartGoalLoopData,
  StopGoalLoopData,
} from '../api/generated'
import type { LaunchAgentPickMetadata } from './launchAgentPickTypes'
import type { GitChangeFile } from './processRunChangesTypes'
import type { ProcessStatusTone } from './processView'
import type { RunModel } from './runModel'

/** What a loop's pill says: its state, with a wait of the host's own told apart from a sign-off, and one that ends by itself from both. */
export type GoalLoopToneKey =
  | 'working'
  | 'needs'
  | 'waiting'
  | 'fault'
  | 'budget'
  | 'reached'
  | 'stopped'
  | 'ended'

export type GoalLoopTone = { label: string; tone: ProcessStatusTone }

/** How an ended round ended. */
export type GoalRoundResult = NonNullable<GoalRoundView['result']>

/** The goal's number at the person's last look, held still while the page is open. */
export type GoalLoopLook = NonNullable<GoalLoopView['look']>

/** One loop's start, as its form sends it. */
export type GoalLoopStart = {
  goalId: string
  spendCapUsd: number
  /** The agent every round is launched with, in the fields of a process launch; on the API with the stored model shown. */
  agent: LaunchAgentPickMetadata & { llmConfigId?: string }
}

/** What the person did to a loop, shown over the backend's last answer until it answers. */
export type GoalLoopAction =
  | { kind: 'stop'; loopId: string }
  | { kind: 'revive'; loopId: string }
  | { kind: 'go-on'; loopId: string }
  /** `toUsd`: what the budget is then, so that it is never added twice. */
  | { kind: 'budget'; loopId: string; byUsd: number; toUsd: number }
  | {
      kind: 'sign-off'
      loopId: string
      choice: 'approve' | 'reject'
      note?: string
      /** The commit that was read; another one is refused. */
      commit: string
    }

/** Body of `POST /goal-loops`. */
export type GoalLoopStartBody = StartGoalLoopData['body']

/** Body of what is only decided, not filled in: stop, start again, go on. */
export type GoalLoopDecidedBody = StopGoalLoopData['body']

/** Body of `POST /goal-loops/:loopId/budget`. */
export type GoalLoopBudgetBody = RaiseGoalLoopBudgetData['body']

/** Body of `POST /goal-loops/:loopId/sign-off`. */
export type GoalLoopSignOffBody = SignOffGoalLoopData['body']

/** The two ends of a change: its base, and the commit that holds it. */
export type GoalLoopDiffRef = { from: string; commit: string }

export type GoalLoopDiffState =
  | { state: 'reading' }
  | { state: 'read'; diff: GitDiffSummary }
  | { state: 'failed'; error: string }

/** A change that has been read, one file after another. */
export type GoalLoopDiffView = {
  /** “3 files”. */
  files: string
  added: string
  removed: string
  changes: GitChangeFile[]
}

/** What a client holds of one project's loop. */
export type GoalLoopState = {
  /** The backend's last answer. */
  answer: GoalLoopAnswer | undefined
  loaded: boolean
  error: string | null
  /** Actions on their way, oldest first. */
  pending: readonly GoalLoopAction[]
  /** A start is on its way. */
  starting: boolean
  /** The look “since your last look” counts from. */
  look: GoalLoopLook | undefined
  /** Stop asks first. */
  stopAsked: boolean
  /** The person chose “New loop” under one that reached its target. */
  choosing: boolean
  /** By `goalLoopDiffKey`. */
  diffs: Readonly<Record<string, GoalLoopDiffState>>
}

/** One cell of a round's row. */
export type GoalRoundRow = {
  n: number
  result: GoalRoundResult
  /** “Kept”. */
  resultLabel: string
  tried: string
  /** “Round 15 · 3 fewer failing”. */
  line: string
  /** “6 h ago”. */
  when: string
  /** “1h 00m”. */
  duration: string
  costUsd: number
  cost: string
  /** The last look stands above this row. */
  lookAbove: boolean
}

export type GoalRoundRows = {
  rows: GoalRoundRow[]
  /** “15 done · 8 kept”. */
  meta: string
  /** “Show all 15” or “Show fewer”; absent when all fit. */
  more?: string
  /** “Last look, 22 h ago”, for the row that has it above. */
  lookLine?: string
  /** What stands in the list before a round has ended. */
  empty?: string
}

export type GoalLoopSinceView = {
  title: string
  /** “22 h ago”. */
  ago: string
  /** “15 → 12”. */
  number: string
  /** “counted tests failing”. */
  measure: string
  /** “2 rounds”. */
  rounds: string
  /** “1 kept, 1 dropped”; empty without a round. */
  results: string
  costUsd: number
  cost: string
  name: string
  /** The rounds that ended since, oldest first. */
  lines: { n: number; result: GoalRoundResult; tried: string }[]
}

export type GoalLoopTile = {
  key: 'measure' | 'target' | 'rounds' | 'budget'
  label: string
  value: string
  sub: string
  /** How full its bar is, 0 to 1; no bar when absent. */
  bar?: number
  /** Draws the bar as used up. */
  spent?: true
}

export type GoalLoopBanner = {
  kind: 'fault' | 'moved' | 'budget' | 'reached'
  tone: ProcessStatusTone
  title: string
  body: string
  /** The first one leads. */
  actions: (
    | { kind: 'go-on'; label: string }
    | { kind: 'budget'; label: string; byUsd: number }
    | { kind: 'new-loop'; label: string }
  )[]
}

/** How the tools of one kind are said, whichever agent calls them. */
export type GoalLiveToolWords = {
  names: RegExp
  /** Leads what the tool was called on; without it only `alone` is said. */
  verb?: string
  /** The whole of it where nothing says what the tool was called on. */
  alone: string
  /** It is called on files, named without their folders. */
  files?: true
}

/** A step in “Working now”: done, at work, not begun, taken off, waiting by itself, or waiting for the person. */
export type GoalWorkRowState = 'done' | 'now' | 'next' | 'void' | 'wait' | 'hold'

/** Whether a loop works, asks the person, or stands still until something else ends. */
export type GoalWorkMood = 'working' | 'asks' | 'waits'

export type GoalWorkRow = {
  name: string
  state: GoalWorkRowState
  /** What its mark says. */
  stateLabel: string
  /** “12m”, “about 4m”, “1h 10m left”; absent when nobody knows. */
  time?: string
  /** “run 2 of 3 or 4”, “turn 18, at most 50”. */
  pill?: string
  detail?: string
  /** The time so far against the last time, or a wait against its whole, 0 to 1; no bar when absent. */
  bar?: number
  /** What the bar or the time is held against. */
  usual?: string
  /** The agent's own last words. */
  says?: string
  /** What its agent does with its last tool, and all of what that was called on. */
  doing?: { text: string; on?: string }
}

/** What a loop does now, step by step. */
export type GoalLoopWork = {
  /** “Round 16”, “Before round 1”. */
  title: string
  /** What the round tries, once its agent said so. */
  tried?: string
  /** The whole of it in one line: the header, the nav row and the list of processes say it. */
  line: string
  mood: GoalWorkMood
  rows: GoalWorkRow[]
  /** When the loop next needs the person; absent when that is not known. */
  you?: string
  /** What the round used so far. */
  cost?: string
  /** The process of the round at work. */
  runId?: string
}

export type GoalLoopHeaderView = {
  name: string
  tone: GoalLoopTone
  kind: string
  /** “since 14 Dec”. */
  since: string
  /** What the loop does now, in one line. */
  now?: { text: string; tone: ProcessStatusTone }
  agent: RunModel
  canStop: boolean
  canStartAgain: boolean
  /** The question under the header while Stop asks. */
  stopAsk?: string
}

export type GoalLoopGoalView = {
  about: string
  rows: { label: string; values: string[] }[]
  fixed: string
}

/** One kept or dropped point of the chart. */
export type GoalLoopChartPoint = {
  n: number
  at: number
  result: GoalRoundResult
  /** Where its mark stands: its own number, else the level it left. */
  value: number
  /** The kept level after it. */
  level: number
  title: string
  tried: string
  /** “3 fewer failing · 24 Dec, 08:24”. */
  line: string
}

/** The loop's numbers over time, before anything is drawn. */
export type GoalLoopChart = {
  /** Where the kept line begins; absent until the loop read its start. */
  start?: { at: number; value: number }
  now?: number
  target: number
  points: GoalLoopChartPoint[]
  /** The last look, when it is inside the chart. */
  look?: number
  /** The time from the left edge to the right one. */
  from: number
  until: number
  legend: { result: GoalRoundResult; text: string }[]
  spoken: string
}

/** The chart laid out for one size, in pixels from the top left. */
export type GoalLoopChartLayout = {
  width: number
  height: number
  plot: { left: number; right: number; top: number; bottom: number }
  /** The kept steps, as an SVG path; empty until the loop read its start. */
  line: string
  marks: { n: number; result: GoalRoundResult; x: number; y: number }[]
  grid: { y: number; label: string }[]
  days: { x: number; label: string; first: boolean }[]
  targetY: number
  /** The band since the last look, up to now. */
  look?: { x: number; width: number }
  /** The words at the right edge, moved apart where they would touch, and clear of a mark on it. */
  ends: { text: string; x: number; y: number; now: boolean }[]
}

export type GoalTestLine = {
  id: string
  name: string
  file?: string
  /** “skipped” or “missing”, when it does not simply fail. */
  note?: Exclude<GoalLostTest['now'], 'failed'>
}

/** One thing to look at first. */
export type GoalLookLine = {
  text: string
  /** Its file and line, where the text does not name the file itself. */
  where?: string
  /** The round it came from, where several are listed together. */
  round?: number
}

/** A round's evidence, the same in its own panel and in the sign-off. */
export type GoalRoundEvidence = {
  n: number
  tried: string
  /** “Round 15 · 3 fewer failing”. */
  line: string
  /** What to look at first, or that there is nothing. This and the rest are absent for a round that was not measured. */
  first?: { title: string; lines: GoalLookLine[] }
  repaired?: { title: string; tests: GoalTestLine[] }
  lost?: { title: string; tests: GoalTestLine[] }
  review?: { title: string; text: string }
  diff?: GoalLoopDiffRef
}

export type GoalRoundPanel = GoalRoundEvidence & {
  kind: 'round'
  title: string
  result: GoalRoundResult
  resultLabel: string
  tone: ProcessStatusTone
  /** “What breaks? · 24 Dec, 08:24”. */
  meta: string
  measure: string
  /** “15 → 12”, or that it was not measured. */
  number: string
  why: string
  steps: { name: GoalRoundStepName; state: 'done' | 'off' | 'bad' | 'now'; label: string }[]
  duration: string
  costUsd: number
  cost: string
  note: string
  earlier?: number
  later?: number
}

export type GoalSignOffRound = GoalRoundEvidence & {
  /** “Round 15 · 3 fewer failing · 2 things to look at”. */
  rowLine: string
}

export type GoalSignOffPanel = {
  kind: 'sign-off'
  title: string
  name: string
  /** “19 → 12 counted tests failing”. */
  headline: string
  /** Something the host has to say about this sign-off: nothing was brought in, and why. */
  notice?: string
  checks: string[]
  first?: { title: string; lines: GoalLookLine[] }
  rounds: GoalSignOffRound[]
  /** The change of the one commit an approval brings in. */
  whole: { title: string; diff: GoalLoopDiffRef }
  compared?: { title: string; text: string }
  unstable?: { title: string; tests: GoalTestLine[] }
  notKept?: { title: string; lines: string[] }
  ignored?: { title: string; tests: GoalTestLine[] }
  limits: string[]
  commit: string
  /** Every diff that has to be on the screen before Approve works. */
  diffs: GoalLoopDiffRef[]
}

/** Which panel is open. */
export type GoalLoopPanelRef = { kind: 'round'; n: number } | { kind: 'sign-off' }

export type GoalLoopStartView = {
  goals: (GoalSummary & { chosen: boolean })[]
  busy: boolean
}

export type GoalLoopDashboard = {
  id: string
  header: GoalLoopHeaderView
  banner?: GoalLoopBanner
  since?: GoalLoopSinceView
  tiles: GoalLoopTile[]
  /** `empty`: what stands in place of a chart with no number to draw yet. */
  chart: { title: string; meta: string; data: GoalLoopChart; empty?: string }
  /** `notice`: why the last approval of it brought nothing in. */
  needs?: { title: string; line: string; notice?: string }
  /** What “Working now” shows step by step; absent where it has only `quiet` to say. */
  work?: GoalLoopWork
  /** What stands in “Working now” without any steps to show. */
  quiet?: string
  goal: GoalLoopGoalView
}

/** The Loop tab's nav row: how the loop stands, and what it does in one line where it says so. */
export type GoalLoopNavState =
  | { state: 'needs' | 'working' | 'waiting'; line?: string; runId?: string }
  | undefined
