import type { GoalRoundStepName } from 'thefactory-tools/types'
import type { ProcessStatusTone } from './processView'
import type { GoalLoopTone, GoalLoopToneKey, GoalRoundResult } from './goalLoopViewTypes'

/** Sent after every write of a goal or a loop, with the project's whole answer. */
export const GOAL_LOOP_UPDATE_EVENT = 'goal:loop-update'

/** How long the page is open before the person counts as having looked at it. */
export const GOAL_LOOP_LOOK_AFTER_MS = 2_000

/** How long the page is out of sight before coming back to it is a new look, not the same one. */
export const GOAL_LOOP_AWAY_MS = 5 * 60_000

/** How often “37m” and “6 h ago” are counted on: both read in minutes. */
export const GOAL_LOOP_TICK_MS = 15_000

/** How many rounds the list shows before “Show all”. */
export const GOAL_LOOP_ROUNDS_SHOWN = 8

/** What the budget banner offers to add, in dollars; the first one leads. */
export const GOAL_LOOP_BUDGET_STEPS: readonly number[] = [250, 500]

/** A budget as a person types it, its amount as the first group. */
export const GOAL_LOOP_BUDGET_PATTERN = /^\$?\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{0,2})?)$/

/** The comma of a decimal keypad that has no point: at most two digits, the cents, stand after it. */
export const GOAL_LOOP_BUDGET_CENTS_COMMA = /(\d),(\d{0,2})$/

/** The budget field's example, in dollars. */
export const GOAL_LOOP_BUDGET_PLACEHOLDER = '250'

/** The answers a reject offers: the next rounds read them. */
export const GOAL_LOOP_REJECT_REASONS: readonly string[] = [
  'Not a real improvement',
  'Too much code for the gain',
  'Wrong direction',
]

/** Between a test's file and its name in a test id. */
export const GOAL_TEST_ID_SEPARATOR = ' › '

/** What stands where a number was not read. */
export const GOAL_LOOP_NO_NUMBER = '—'

export const GOAL_LOOP_TONES: Record<GoalLoopToneKey, GoalLoopTone> = {
  working: { label: 'Working', tone: 'running' },
  needs: { label: 'Needs you', tone: 'on_hold' },
  fault: { label: 'Could not run', tone: 'stuck' },
  budget: { label: 'Budget spent', tone: 'working' },
  reached: { label: 'Target reached', tone: 'done' },
  stopped: { label: 'Stopped', tone: 'queued' },
  ended: { label: 'Stopped', tone: 'queued' },
}

export const GOAL_ROUND_RESULTS: Record<
  GoalRoundResult,
  { label: string; tone: ProcessStatusTone }
> = {
  kept: { label: 'Kept', tone: 'done' },
  dropped: { label: 'Dropped', tone: 'queued' },
  void: { label: 'Void', tone: 'stuck' },
}

/** The step a round's own number is read in. */
export const GOAL_ROUND_MEASURE_STEP: GoalRoundStepName = 'Measure'

const counted = (count: number, one: string): string => `${count} ${count === 1 ? one : `${one}s`}`

/** The chart's margins in pixels, wide and on a phone: its words at the right edge stand in the last one. */
export const GOAL_LOOP_CHART_MARGINS = {
  wide: { left: 36, top: 24, bottom: 26, right: 118 },
  compact: { left: 36, top: 24, bottom: 26, right: 62 },
} as const

/** The chart's height in pixels, wide and on a phone, and the width it is drawn as on a phone below. */
export const GOAL_LOOP_CHART_HEIGHTS = { wide: 262, compact: 210 } as const
export const GOAL_LOOP_CHART_COMPACT_BELOW = 400

/** The narrowest the chart's own plot gets, and the least room between two of its words. */
export const GOAL_LOOP_CHART_MIN_PLOT = 60
export const GOAL_LOOP_CHART_DAY_GAP = 48
export const GOAL_LOOP_CHART_HOUR_GAP = 48
export const GOAL_LOOP_CHART_END_GAP = 14

/** From the plot's right edge to its words, and from a mark that stands on that edge. */
export const GOAL_LOOP_CHART_END_ROOM = 8
export const GOAL_LOOP_CHART_END_ROOM_AT_MARK = 14

/** Every word of the Loop tab that is not in the loop's own record. */
export const GOAL_LOOP_COPY = {
  mainLoop: 'Main loop',
  chip: 'Loop',
  back: 'Back to the loop',
  since: (day: string) => `since ${day}`,
  ask: 'Ask about this loop',
  loadFailed: 'Could not read the loop.',
  actionFailed: 'That did not go through.',
  diffFailed: 'Could not read the change.',
  diffAgain: 'Try again',
  roundName: (n: number) => `Round ${n}`,

  stop: {
    button: 'Stop the loop',
    askWithRound:
      'Stop the loop? The round in progress is dropped. Everything kept stays, and you can start again.',
    ask: 'Stop the loop? Everything kept stays, and you can start again.',
    confirm: 'Stop',
    cancel: 'Keep going',
    again: 'Start again',
    roundWhy: 'stopped by you',
    line: 'Stopped by you',
  },

  look: {
    title: 'Since your last look',
    number: (from: string, to: string) => `${from} → ${to}`,
    rounds: (count: number) => counted(count, 'round'),
    mark: 'Last look',
    line: (ago: string) => `Last look, ${ago}`,
  },

  tiles: {
    from: (start: string) => `from ${start} at the start`,
    notRead: 'not read yet',
    target: 'Target',
    toGo: (count: string) => `${count} to go`,
    there: 'reached',
    rounds: 'Rounds',
    kept: (kept: number, since: number) =>
      `${kept} kept · ${since === 0 ? 'the last one kept' : `${counted(since, 'round')} since`}`,
    noneKept: '0 kept',
    budget: 'Budget',
    of: (budget: string) => `of ${budget}`,
  },

  chart: {
    lowerIsBetter: 'lower is better',
    now: (value: string) => `Now ${value}`,
    target: (value: string) => `Target ${value}`,
    legend: (label: string, count: number) => `${label} ${count}`,
    spoken: (measure: string, now: string, target: string) =>
      `${measure} over time. Now ${now}, target ${target}`,
  },

  needs: {
    title: 'Needs you',
    signOff: (count: number) => `Sign off ${counted(count, 'kept change')}`,
    line: (name: string, from: string, to: string) => `${name} · ${from} → ${to}`,
    review: 'Review',
  },

  now: {
    title: 'Working now',
    openProcess: 'Open process',
    afterSignOff: 'Nothing. It goes on after your sign-off.',
    notRunning: 'Nothing. The loop is not running.',
    before: 'Nothing yet. The first round is being prepared.',
    between: 'Nothing yet. It goes on by itself.',
    at: (step: string, detail: string) => (detail ? `${step} · ${detail}` : step),
  },

  rounds: {
    title: 'Rounds',
    done: (done: number, kept: number) => `${done} done · ${kept} kept`,
    all: 'All',
    kept: 'Kept',
    line: (n: number, why: string) => `Round ${n} · ${why}`,
    showAll: (count: number) => `Show all ${count}`,
    showFewer: 'Show fewer',
  },

  goal: {
    title: 'Goal and limits',
    measure: 'Measure',
    measureLine: (measure: string) => `${measure}, lower is better`,
    target: 'Target',
    budget: 'Budget',
    limits: 'Limits',
    fixed: 'Fixed at the start. The loop cannot change its goal, its measure or its limits.',
  },

  banner: {
    goOn: 'Go on',
    notMeasured: 'The last round could not be measured, twice',
    couldNotRun: 'The loop could not go on, twice',
    faultBody: (why: string) => `${why} The round’s work is safe and nothing was decided.`,
    faultBodyNoWork: (why: string) => `${why} Nothing kept was lost.`,
    checkoutBehind: 'Your checkout did not follow',
    moved: 'The kept changes no longer hold',
    movedBody: (why: string) =>
      `The project changed since they were measured: ${why}. Going on drops these changes and starts from the project as it is now.`,
    budget: 'The budget is spent',
    budgetBody: (spent: string, budget: string) =>
      `${spent} of ${budget}, not enough for another round. The loop waits.`,
    add: (usd: string) => `Add ${usd}`,
    reached: (value: string) => `Target reached: ${value}`,
    reachedBody: 'The loop stopped by itself. Everything it kept is signed off.',
    newLoop: 'New loop',
  },

  round: {
    earlier: 'Earlier round',
    later: 'Later round',
    close: 'Close',
    notMeasured: 'Not measured',
    why: 'Why',
    notReached: 'not reached',
    failed: 'failed',
    repaired: (count: number) => `${counted(count, 'test')} repaired`,
    broken: (count: number) => `${counted(count, 'test')} broken`,
    lookFirst: 'Look at first',
    nothingFirst: 'Nothing unusual to look at first',
    reviewer: 'The reviewer says',
    files: (count: number) => counted(count, 'file'),
    signedOff: 'Signed off and in the project.',
    kept: 'Kept by the loop.',
    keptOnly: 'Kept by the loop. It reaches the project only with your sign-off.',
    takenOff: 'Taken off again. The next rounds see why, so it is not tried twice.',
  },

  signOff: {
    title: (count: number) => `Sign off ${counted(count, 'kept change')}`,
    headline: (from: string, to: string, measure: string) => `${from} → ${to} ${measure}`,
    measuredAgain: (value: string) =>
      `Measured again together, on the project as it is now: ${value}`,
    nothingBroken: 'Nothing that worked before fails now',
    onlyAllowed: 'Only allowed files changed',
    lookAt: (count: number) => `${counted(count, 'thing')} to look at`,
    whole: 'The one change you approve',
    tooLarge: (paths: readonly string[]) =>
      `${counted(paths.length, 'file')} ${paths.length === 1 ? 'is' : 'are'} too large to show: ${paths.join(', ')}`,
    compared: 'Maps of real projects',
    unstable: (count: number) => `${counted(count, 'test')} passed only sometimes`,
    notKept: (count: number) => `${counted(count, 'round')} not kept`,
    notKeptLine: (tried: string, why: string) => `${tried}: ${why}`,
    ignored: (count: number) => `${counted(count, 'test')} not compared`,
    approve: 'Approve',
    reject: 'Reject',
    whyReject: 'Why? The next rounds will know.',
    back: 'Back',
    reading: 'Reading the changes…',
    rejectedWhy: (note?: string) => (note ? `rejected by you: ${note}` : 'rejected by you'),
  },

  start: {
    none: 'No loop yet',
    about: 'A loop works towards one goal, round after round. It keeps only what measures better.',
    title: 'Start a loop',
    goal: 'Approved goal',
    noGoal: 'No approved goal yet. Ask for one in this project’s chat.',
    agent: 'Agent',
    budget: 'Budget (required)',
    button: 'Start loop',
    starting: 'Starting…',
    back: 'Back',
  },

  nav: {
    needs: '1 loop needs you',
    working: 'The loop is working',
  },
} as const
