import type {
  GoalAgentPicked,
  GoalLoopAnswer,
  GoalLoopView,
  GoalLostTest,
  GoalRoundPause,
  GoalRoundView,
  GoalSummary,
  ProcessTurnLimit,
} from 'thefactory-tools/types'
import type {
  GitDiffSummary,
  RaiseGoalLoopBudgetData,
  SetGoalLoopAgentsData,
  SignOffGoalLoopData,
  StartGoalLoopData,
  StopGoalLoopData,
  TryGoalLoopAgentAgainData,
} from '../api/generated'
import type { ModelChipApiConfig } from './modelChipTypes'
import type { GitChangeFile } from './processRunChangesTypes'
import type { ProcessStatusTone } from './processView'
import type { RunModel } from './runModel'
import type { RunReviewFacts } from './runReviewTypes'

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

/** How a round that is listed stands: how it ended, or that it stands still with its work kept. */
export type GoalRoundShown = GoalRoundResult | 'paused'

/** A round nobody judged yet that stands still: it goes on from the step that is paused. */
export type GoalPausedRound = GoalRoundView & { paused: GoalRoundPause }

/** The goal's number at the person's last look, held still while the page is open. */
export type GoalLoopLook = NonNullable<GoalLoopView['look']>

/** One loop's start, as its form sends it. */
export type GoalLoopStart = {
  goalId: string
  spendCapUsd: number
  /** Its agents in their order: each round goes to the first that can work. */
  agents: readonly GoalAgentDraft[]
}

/** One agent of a list a person puts together: known by its own `id` wherever it stands. */
export type GoalAgentDraft = GoalAgentPicked & {
  id: string
  /** Absent until somebody chose a number: each step then gets the usual turns. */
  turnLimit?: ProcessTurnLimit
}

/** A loop's list as the person changes it, before it is saved. */
export type GoalAgentsDraft = {
  rows: readonly GoalAgentDraft[]
  /** The loop's own list the changes were begun from. */
  from: readonly GoalAgentDraft[]
}

/** Why something asked of a list of agents was refused. */
export type GoalAgentsRefusal = {
  of: 'start' | 'save' | 'try-again'
  text: string
  /** The agent it is about; absent when it is about none of them. */
  id?: string
}

/** What the person did to a loop, shown over the backend's last answer until it answers. */
export type GoalLoopAction =
  | { kind: 'stop'; loopId: string }
  | { kind: 'revive'; loopId: string }
  | { kind: 'go-on'; loopId: string }
  /** `toUsd`: what the budget is then, so that it is never added twice. */
  | { kind: 'budget'; loopId: string; byUsd: number; toUsd: number }
  | { kind: 'agents'; loopId: string; rows: readonly GoalAgentDraft[] }
  | { kind: 'try-again'; loopId: string; agent: GoalAgentPicked }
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

/** Body of `POST /goal-loops/:loopId/agents`. */
export type GoalLoopAgentsBody = SetGoalLoopAgentsData['body']

/** Body of `POST /goal-loops/:loopId/agents/try-again`. */
export type GoalLoopTryAgainBody = TryGoalLoopAgentAgainData['body']

/** One agent as a start and a saved list name it. */
export type GoalAgentAsked = GoalLoopAgentsBody['agents'][number]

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

/** The start of a loop as it is filled in. */
export type GoalLoopStartForm = {
  /** The goal that was chosen; absent for the one shown first. */
  goalId?: string
  /** The budget as typed. */
  budget: string
  /** Absent until the person changed the list: it is their own run agent. */
  agents?: readonly GoalAgentDraft[]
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
  /** The person chose “New loop” under one that is over. */
  choosing: boolean
  /** By `goalLoopDiffKey`. */
  diffs: Readonly<Record<string, GoalLoopDiffState>>
  /** The person's changes to the loop's agents; absent while there are none. */
  agentsDraft: GoalAgentsDraft | undefined
  agentsRefusal: GoalAgentsRefusal | undefined
  /** The list was saved, and nothing of it changed since: the first round it counts for. */
  agentsSaved: number | undefined
  startForm: GoalLoopStartForm
}

/** Where an agent of a list stands: at work, away, its limit used up, able to work, or not used so far. */
export type GoalAgentStanding = 'now' | 'away' | 'used-up' | 'ready' | 'unused'

export type GoalAgentStatus = { standing: GoalAgentStanding; text: string; why?: string }

/** What an agent used of its limit, or its limit alone where nothing is known of the first. */
export type GoalAgentMoney = {
  /** The amount that leads: “$12” of “$12 of $100”. */
  lead?: string
  text: string
  hasLimit: boolean
  /** How much of the limit is used, 0 to 1; no bar when absent. */
  share?: number
  /** All of it is used. */
  isSpent?: true
}

export type GoalAgentMenuKey = 'up' | 'down' | 'limit' | 'turns' | 'try-again' | 'remove'

export type GoalAgentMenuItem = {
  key: GoalAgentMenuKey
  label: string
  /** The value it stands at: “$100”. */
  hint?: string
  isOff?: true
  isDanger?: true
}

/** What keeps a list from being sent, at the agent it is about. */
export type GoalAgentTrouble = {
  text: string
  /** The limit that would put it right, and what the button for it says. */
  use?: { usd: number; label: string }
}

/** What one agent did in a loop, over all its rounds: its time and its cost as a run's chips have them, and a short count beside them. */
export type GoalAgentWork = {
  facts: Partial<Pick<RunReviewFacts, 'costLabel' | 'durationLabel' | 'cost' | 'timeDetails'>>
  /** “3 rounds · 11 attempts”. */
  count: string
  /** What heads the details of its time, and of its cost. */
  timeTitle: string
  costTitle: string
  /** What of the cost its details do not hold; absent when they hold all of it. */
  costNote?: string
}

/** One agent of a list, as every platform draws it. */
export type GoalAgentRow = {
  id: string
  /** Its place, counted from 1. */
  n: number
  /** “Codex · gpt-5”. */
  name: string
  status?: GoalAgentStatus
  /** Its login where its CLI has more than one, its effort, and its turns when somebody chose them. */
  more?: string
  /** Absent for an agent that did nothing in the loop. */
  work?: GoalAgentWork
  /** Absent at a start with one agent that has no limit. */
  money?: GoalAgentMoney
  /** What the amount's button does, said to a screen reader. */
  moneyLabel: string
  /** What the handle that moves it says; absent where there is nothing to move it past. */
  moveLabel?: string
  menuLabel: string
  /** Empty at a start with one agent that is as it came. */
  menu: GoalAgentMenuItem[]
  trouble?: GoalAgentTrouble
}

/** The one number of an agent that is being typed, in its own row. */
export type GoalAgentNumber = {
  id: string
  kind: 'limit' | 'turns'
  text: string
  label: string
  /** What stands before the field, and after it. */
  before: string
  after?: string
  placeholder: string
  hint?: string
  /** The hint says what is wrong with it. */
  isBad: boolean
  canSet: boolean
  /** A limit is set that can be taken away. */
  canClear: boolean
}

/** What the chooser of one agent reports. */
export type GoalAgentPick =
  | { cli: string; login: string | undefined; model: string | undefined }
  | { model: string }
  | { login: string }
  | { effort: string | undefined }
  | { api: ModelChipApiConfig }
  /** The API itself, on the model the person's runs use. */
  | { toApi: ModelChipApiConfig | undefined }

/** What an agent can be made of: the CLIs that are on with their logins and models, and the stored API models. */
export type GoalAgentChoices = {
  clis: readonly string[]
  logins: Readonly<Record<string, readonly { id: string }[]>>
  models: Readonly<Record<string, string | undefined>>
  configs: readonly ModelChipApiConfig[]
}

/** A model as the chip of its agent names it; `undefined` where its CLI names none. */
export type GoalAgentModelName = (agent: GoalAgentPicked) => string | undefined

/** What a list of agents is read with. */
export type GoalAgentRowsContext = {
  /** The loop as shown; absent at a start, where nothing was used and nobody works. */
  loop?: GoalLoopView | undefined
  now: number
  refusal?: GoalAgentsRefusal | undefined
  /** The login of an agent, where its CLI has more than one. */
  loginName?: (agent: GoalAgentDraft) => string | undefined
  modelName?: GoalAgentModelName | undefined
}

/** One agent of the header's line. */
export type GoalAgentLineEntry = {
  id: string
  /** Its place, counted from 1; absent where it is the only one. */
  n?: number
  /** “Codex”. */
  name: string
  standing: GoalAgentStanding
  /** “until 15:05”, “$12 of $100”. */
  note?: string
  /** Its whole name and how it stands. */
  title: string
}

/** The header's line: the loop's agents in their order, as they are saved. */
export type GoalAgentsLine = {
  label: string
  agents: GoalAgentLineEntry[]
  /** The one a small screen shows: at work, else the first. */
  lead: number
  /** “and 3 more”, beside that one. */
  others?: string
  /** “Not saved”, while the person's changes are not. */
  unsaved?: string
}

/** What the end of the list is read with. */
export type GoalAgentsFootContext = {
  rows: readonly GoalAgentDraft[]
  now: number
  /** The list holds changes that are not saved. */
  isChanged: boolean
  /** The loop's own list is another than the one the changes were begun from. */
  isMoved: boolean
  /** A number stands in one of its rows that cannot be. */
  isBadNumber?: boolean
  /** The first round the saved list counts for, once it was saved here. */
  savedFrom?: number | undefined
  refusal?: GoalAgentsRefusal | undefined
  modelName?: GoalAgentModelName | undefined
}

/** The end of the list: what is not saved yet, or from when the saved list counts. */
export type GoalAgentsFoot = {
  state: 'saved' | 'unsaved' | 'refused'
  lead: string
  text: string
  /** Absent once saved. */
  canSave?: boolean
}

/** One cell of a round's row. */
export type GoalRoundRow = {
  n: number
  result: GoalRoundShown
  /** “Kept”. */
  resultLabel: string
  tried: string
  /** “Round 15 · 3 fewer failing”, and between the two the round it repairs. */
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
  /** “15 done · 8 kept”, and that one is paused. */
  meta: string
  /** “Show all 15” or “Show fewer”; absent when all fit. */
  more?: string
  /** “Last look, 22 h ago”, for the row that has it above. */
  lookLine?: string
  /** What stands in the list while there is no round to list. */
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
  /** The rounds that ended or were paused since, oldest first. */
  lines: { n: number; result: GoalRoundShown; tried: string }[]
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

/** A step in “Working now”: done, at work, not begun, waiting by itself, or waiting for the person. */
export type GoalWorkRowState = 'done' | 'now' | 'next' | 'wait' | 'hold'

/** Whether a loop works, asks the person, or stands still until something else ends. */
export type GoalWorkMood = 'working' | 'asks' | 'waits'

export type GoalWorkRow = {
  name: string
  state: GoalWorkRowState
  /** What its mark says. */
  stateLabel: string
  /** “12m”, “about 4m”, “1h 10m left”; absent when nobody knows. */
  time?: string
  /** “run 2 of 3 or 4”, “turn 18, at most 50”, “Paused”. */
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
  /** “repairs round 16”, beside its title, where it goes on from that one's work. */
  repairs?: string
  /** What the round tries, once its agent said so. */
  tried?: string
  /** The agents of the round in their order, where several worked on it. */
  by?: string
  /** The whole of it in one line: the header, the nav row and the list of processes say it. */
  line: string
  mood: GoalWorkMood
  rows: GoalWorkRow[]
  /** When the loop next needs the person; absent when that is not known. */
  you?: string
  /** What the round used so far. */
  cost?: string
  /** The process of the round at work, or of the one that stands still. */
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

/** One round of the chart. */
export type GoalLoopChartPoint = {
  n: number
  at: number
  result: GoalRoundShown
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
  legend: { result: GoalRoundShown; text: string }[]
  spoken: string
}

/** The chart laid out for one size, in pixels from the top left. */
export type GoalLoopChartLayout = {
  width: number
  height: number
  plot: { left: number; right: number; top: number; bottom: number }
  /** The kept steps, as an SVG path; empty until the loop read its start. */
  line: string
  marks: { n: number; result: GoalRoundShown; x: number; y: number }[]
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
  /** Each agent with what it used, where several worked on it. */
  agents?: { title: string; lines: string[] }
  /** What to look at first, or that there is nothing. This and the rest are absent for a round that ended without a measurement. */
  first?: { title: string; lines: GoalLookLine[] }
  repaired?: { title: string; tests: GoalTestLine[] }
  lost?: { title: string; tests: GoalTestLine[] }
  review?: { title: string; text: string }
  diff?: GoalLoopDiffRef
}

export type GoalRoundPanel = GoalRoundEvidence & {
  kind: 'round'
  title: string
  result: GoalRoundShown
  resultLabel: string
  tone: ProcessStatusTone
  /** “What breaks? · 24 Dec, 08:24”. */
  meta: string
  /** The round whose work it goes on from: “repairs”, and “round 16”, which opens that one. */
  repairs?: { lead: string; name: string; n: number }
  measure: string
  /** “15 → 12”, or that it was not measured. */
  number: string
  why: string
  steps: (GoalRoundView['steps'][number] & { label: string })[]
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
  /** The round that stands still meanwhile, built on what is decided: what either answer means for it. */
  paused?: { title: string; text: string; ifRejected: string }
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
export type GoalLoopPanelRef =
  | { kind: 'round'; n: number }
  | { kind: 'sign-off' }
  | { kind: 'agents' }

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
