import type { GoalRoundStepName } from 'thefactory-tools/types'
import type { ProcessStatusTone } from './processView'
import type {
  GoalLiveToolWords,
  GoalLoopTone,
  GoalLoopToneKey,
  GoalRoundShown,
  GoalWorkMood,
  GoalWorkRowState,
} from './goalLoopViewTypes'

/** Sent after every write of a goal or a loop, with the project's whole answer. */
export const GOAL_LOOP_UPDATE_EVENT = 'goal:loop-update'

/** How long the page is open before the person counts as having looked at it. */
export const GOAL_LOOP_LOOK_AFTER_MS = 2_000

/** How long the page is out of sight before coming back to it is a new look, not the same one. */
export const GOAL_LOOP_AWAY_MS = 5 * 60_000

/** How often “37m” and “6 h ago” are counted on: both read in minutes. */
export const GOAL_LOOP_TICK_MS = 15_000

/** What rounds to no minute at all, and is said as less than one. */
export const GOAL_UNDER_A_MINUTE_MS = 30_000

/** How many rounds the list shows before “Show all”. */
export const GOAL_LOOP_ROUNDS_SHOWN = 8

/** What the budget banner offers to add, in dollars; the first one leads. */
export const GOAL_LOOP_BUDGET_STEPS: readonly number[] = [250, 500]

/** A budget as a person types it, its amount as the first group. */
export const GOAL_LOOP_BUDGET_PATTERN = /^\$?\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{0,2})?)$/

/** The comma of a decimal keypad that has no point: at most two digits, the cents, stand after it. */
export const GOAL_LOOP_BUDGET_CENTS_COMMA = /(\d),(\d{0,2})$/

/** What the backend sets before the reason it refuses one agent of several for: the reason stands at that agent. */
export const GOAL_AGENT_REFUSED_AT = /^Agent \d+ of the list: /

/** A number of turns as a person types it. */
export const GOAL_AGENT_TURNS_PATTERN = /^\s*(\d{1,5})\s*$/

/** The limit field's example, in dollars. */
export const GOAL_AGENT_LIMIT_PLACEHOLDER = '100'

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
  waiting: { label: 'Waiting', tone: 'queued' },
  fault: { label: 'Could not run', tone: 'stuck' },
  budget: { label: 'Budget spent', tone: 'working' },
  reached: { label: 'Target reached', tone: 'done' },
  stopped: { label: 'Stopped', tone: 'queued' },
  ended: { label: 'Stopped', tone: 'queued' },
}

export const GOAL_ROUND_RESULTS: Record<
  GoalRoundShown,
  { label: string; tone: ProcessStatusTone }
> = {
  kept: { label: 'Kept', tone: 'done' },
  dropped: { label: 'Dropped', tone: 'queued' },
  void: { label: 'Void', tone: 'stuck' },
  paused: { label: 'Paused', tone: 'queued' },
}

/** The order in which the counts of rounds are said. */
export const GOAL_ROUNDS_IN_ORDER: readonly GoalRoundShown[] = ['kept', 'dropped', 'void', 'paused']

/** What the mark of each step in “Working now” says. */
export const GOAL_WORK_STATE_LABELS: Record<GoalWorkRowState, string> = {
  done: 'Done',
  now: 'Running',
  next: 'Not started',
  wait: 'Waiting',
  hold: 'Needs you',
}

/** The tone of the one line that says what a loop does. */
export const GOAL_WORK_MOOD_TONES: Record<GoalWorkMood, ProcessStatusTone> = {
  working: 'running',
  asks: 'on_hold',
  waits: 'queued',
}

/** What an agent does with a tool, by the tool's name; the first one that fits. */
export const GOAL_LIVE_TOOL_WORDS: readonly GoalLiveToolWords[] = [
  {
    names: /^((google_?)?web_?(search|fetch)|search_?web|fetch(_?url)?|read_?url(_?content)?)$/i,
    verb: 'Looks up',
    alone: 'Looks something up on the web',
  },
  { names: /todo|^update_?plan$/i, alone: 'Plans its steps' },
  {
    names: /^(ls|list_?(dir(ectory)?|files?|contents?)|get_?file_?tree)$/i,
    verb: 'Lists',
    alone: 'Lists files',
  },
  {
    names:
      /^((read|view|open|cat)(_?(many_?)?(file(_?ranges?|s)?|paths?|image|notebook))?|get_?file_?content|get_?code|ast_?get_?outline)$/i,
    verb: 'Reads',
    alone: 'Reads files',
    files: true,
  },
  {
    names: /^(delete|remove)(_?(files?|paths?))?$/i,
    verb: 'Deletes',
    alone: 'Deletes files',
    files: true,
  },
  {
    names:
      /^((multi_?|notebook_?|ast_?|file_?)?edit(_?(files?|node))?|(create|update|write)(_?(to_?)?files?)?|write_?(strict_?patch|fuzzy_?patch|exact_?replaces|structured_?diff_?to_?file)|apply_?patch|(str_?|search_?)?replace(_?(file_?content|in_?file|editor))?|str_?replace_?(based_?)?edit_?(tool)?|file_?change|rename_?paths|ast_?rename_?symbol)$/i,
    verb: 'Edits',
    alone: 'Edits files',
    files: true,
  },
  {
    names:
      /^(bash|(run_?|local_?)?shell(_?command)?|exec(ute)?(_?command)?|command(_?execution)?|run_?(command|terminal(_?cmd)?)|terminal)$/i,
    verb: 'Runs',
    alone: 'Runs a command',
  },
  {
    names:
      /^((git_?)?grep(_?(files?|search))?|glob|find|search(_?files?\w*)?|(codebase|sem(antic)?|file)_?search|search_?knowledge(_?map)?|ask_?knowledge)$/i,
    verb: 'Searches',
    alone: 'Searches the files',
  },
]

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

/** The least room between the mark of a paused round and the one before it. */
export const GOAL_LOOP_CHART_PAUSE_GAP = 9

/** From the plot's right edge to its words, and from a mark that stands on that edge. */
export const GOAL_LOOP_CHART_END_ROOM = 8
export const GOAL_LOOP_CHART_END_ROOM_AT_MARK = 14

/** Every word of the Loop tab that is not in the loop's own record. */
export const GOAL_LOOP_COPY = {
  about: (cost: string) => `about ${cost}`,
  range: (least: string, most: string) => `${least} to ${most}`,
  mainLoop: 'Main loop',
  chip: 'Loop',
  back: 'Back to the loop',
  open: 'Open the Loop tab',
  since: (day: string) => `since ${day}`,
  ask: 'Ask about this loop',
  loadFailed: 'Could not read the loop.',
  actionFailed: 'That did not go through.',
  diffFailed: 'Could not read the change.',
  diffAgain: 'Try again',
  roundName: (n: number) => `Round ${n}`,

  repairs: {
    lead: 'repairs',
    name: (n: number) => `round ${n}`,
  },

  stop: {
    button: 'Stop the loop',
    askWithRound:
      'Stop the loop? The round in progress is kept, like everything before it. Start again, and it goes on where it stood.',
    ask: 'Stop the loop? Everything kept stays, and you can start again.',
    confirm: 'Stop',
    cancel: 'Keep going',
    again: 'Start again',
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
    ofEstimated: (budget: string) => `of ${budget}, a part estimated`,
  },

  chart: {
    lowerIsBetter: 'lower is better',
    empty: 'The line begins with the starting point.',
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
  },

  work: {
    beforeRound: (n: number) => `Before round ${n}`,
    between: 'Between rounds',
    signOff: 'Sign-off',
    nothingRuns: 'Nothing runs',
    together: (count: number) =>
      count === 1 ? '1 kept round again' : `${count} kept rounds together`,
    keptRounds: (count: number) => counted(count, 'kept round'),
    parts: {
      install: 'Install the container',
      'read-base': 'Read the starting point',
      'read-change': 'Read the change',
      'run-exam': 'Exam',
      'run-checks': 'Checks',
      'run-compare': 'Compare real projects',
    },
    readProject: 'Read the project as it is now',
    readTogether: (count: number) =>
      count === 1 ? 'Read it with the change' : `Read it with the ${count} changes`,
    measured: 'Measured together',
    yourSignOff: 'Your sign-off',
    testsChanged: 'Stopped: its tests changed',
    bringIn: 'Bring in what you approved',

    line: {
      install: 'Installing the container',
      start: 'Reading the starting point',
      together: (count: number) =>
        count === 1
          ? 'Measuring the kept round again'
          : `Measuring the ${count} kept rounds together`,
      signOff: (count: number) => `Your sign-off, ${counted(count, 'kept change')}`,
      bringIn: 'Bringing in what you approved',
      step: (round: string, step: string) => `${round}: ${step}`,
      with: (what: string, more: string) => `${what}, ${more}`,
      run: (n: number) => `run ${n}`,
      turn: (n: number) => `turn ${n}`,
      starting: 'starting',
      waitsTurn: 'waits its turn',
      gettingReady: 'getting ready',
      goesOn: (what: string, at: string) => `${what}, goes on at ${at}`,
      nextTry: (what: string, at: string) => `${what}, next try at ${at}`,
      goesOnNow: (what: string) => `${what}, goes on in a moment`,
      triesNow: (what: string) => `${what}, tries again in a moment`,
    },

    run: (n: number, least: number, most: number) => {
      if (least === most) return `run ${n} of ${most}`
      return most === least + 1 ? `run ${n} of ${least} or ${most}` : `run ${n}, at most ${most}`
    },
    turn: (n: number, limit?: number) =>
      limit === undefined ? `turn ${n}` : `turn ${n}, at most ${limit}`,
    sentence: (words: string) => `${words}.`,

    tests: {
      counted: 'The counted tests',
      all: 'All tests',
      again: 'Some tests once more',
    },
    detail: {
      plain: (tests: string) => `${tests}.`,
      beforeAnything: (tests: string) => `${tests}, before anything is changed.`,
      onKept: (tests: string) => `${tests}, on the last kept commit.`,
      enoughGain: (tests: string) => `${tests}. Run 1 found enough of a gain to go on.`,
      installOnce: 'Later rounds use it again.',
      installFirst: 'Installs the container first.',
      keptStays: 'Everything kept stays.',
      testsChanged: (tests: string) =>
        `No longer the tests you approved: ${tests}. Everything kept stays.`,
      since: (at: string) => `Waiting since ${at}. Nothing runs until you answer.`,
    },

    usual: {
      last: (time: string) => `About ${time} last time`,
      lastUnder: 'Under 1m last time',
      over: (last: string, by: string) => `${last}. ${by} longer so far.`,
      rounds: (range: string, count: number) => `${range} in the last ${count} rounds`,
      none: 'No earlier time to compare with.',
      noneWithLimit: (limit: string) =>
        `No earlier time to compare with. It stops at ${limit} at the latest.`,
    },
    next: {
      about: (time: string) => `about ${time}`,
      upTo: (time: string) => `up to ${time}`,
    },
    under: 'under 1m',

    machine: {
      waits: 'Waits its turn on this machine.',
      next: 'Waits its turn on this machine, next in line.',
      before: (count: number) =>
        `Waits its turn on this machine. ${counted(count, 'other job')} ${count === 1 ? 'goes' : 'go'} first.`,
    },

    agent: {
      says: 'The agent says',
      limit: 'Agent’s limit reached',
      providerDown: 'Agent’s provider is down',
      noneYet: 'No agent can work yet',
      none: 'No agent can work',
      opensAt: (at: string) => `It opens again at ${at}. The loop goes on by itself.`,
      firstAt: (at: string) =>
        `The first agent can work again at ${at}. The loop goes on by itself.`,
      notSaid: (at: string) =>
        `The agent did not say when it opens again. The loop tries again at ${at}.`,
      triesAt: (at: string) => `The loop tries again at ${at}.`,
      opensNow: 'The time is up. The loop goes on by itself in a moment.',
      triesNow: 'The loop tries again in a moment.',
      left: (time: string) => `${time} left`,
      share: (waited: string, whole: string) => `${waited} of ${whole}`,
      reason: (name: string, why: string) => `${name}: ${why}.`,
      while: (name: string, detail: string) => `${name}. ${detail}`,
      uses: (tool: string, on?: string) => (on ? `Uses ${tool}: ${on}` : `Uses ${tool}`),
      does: (verb: string, on: string) => `${verb} ${on}`,
    },

    you: {
      title: 'Needs you',
      after: (kept: number, rounds: number) =>
        `After ${counted(kept, 'kept round')}, or ${rounds} in all`,
      afterMore: (kept: number, rounds: number) =>
        `After ${kept} more kept ${kept === 1 ? 'round' : 'rounds'}, or ${rounds} more in all`,
      afterThis: 'After this round',
      afterNext: 'After the next round',
      inAbout: (time: string) => `In about ${time}, for the sign-off`,
      inAtLeast: (time: string) => `In ${time} or more, for the sign-off`,
      soon: 'Soon, for the sign-off',
      whenDone: 'When this is done, for the sign-off',
      notNow: 'Not now',
      now: 'Now',
      startAgain: 'To start it again',
    },
  },

  agents: {
    title: 'Agents',
    one: 'Agent',
    rule: 'Each round goes to the first that can work.',
    titled: (title: string, rule: string) => `${title}. ${rule}`,
    alone: 'If it cannot work, the loop waits. Add another, and that one takes over.',
    aloneAtStart: 'It takes over when the first cannot work.',
    add: 'Add agent',
    change: 'Change',
    others: (count: number) => `and ${count} more`,
    unsaved: 'Not saved',
    show: (name: string) => `Agent ${name}. Show the agents`,
    showHint: 'Show the agents',
    api: 'API',
    named: (via: string, model: string) => `${via} · ${model}`,
    entry: (name: string, status: string) => `${name}: ${status}`,

    status: {
      now: (round: number) => `Works on round ${round}`,
      usedUp: 'Limit used up',
      awayUntil: (at: string) => `Away until ${at}`,
      awayTries: (at: string) => `Away, next try at ${at}`,
      away: 'Away',
      gaveUp: (round: number) => `Came no further with round ${round}`,
      ready: 'Ready',
      unused: 'Not used yet',
    },
    work: {
      round: (n: number) => `Round ${n}`,
      rounds: (count: number) => `${count} rounds`,
      attempts: (count: number) => (count === 1 ? '1 attempt' : `${count} attempts`),
      atLeast: (count: string) => `at least ${count}`,
      costTitle: 'Used in this loop, at list price',
      timeTitle: 'Worked in this loop',
      atWork: (usd: string) => `${usd} of it is the attempt at work, which has no details yet.`,
      noDetails: (usd: string) => `${usd} of it has no details.`,
    },
    until: (at: string) => `until ${at}`,
    effort: (level: string) => `${level} effort`,
    turns: (count: number) => `at most ${count} turns per step`,

    money: {
      of: (usd: string) => `of ${usd}`,
      limit: 'limit',
      none: 'No limit',
      label: (name: string) => `Spending limit of ${name}`,
      hint: 'Set a spending limit',
    },

    move: (name: string, n: number, count: number) => `Move ${name}. Number ${n} of ${count}`,
    moveHint: 'Drag, or press the arrow keys',

    menu: {
      label: (name: string) => `More for ${name}`,
      up: 'Move up',
      down: 'Move down',
      limit: 'Spending limit',
      noLimit: 'None',
      turns: 'Turns per step',
      atMost: (count: number) => `At most ${count}`,
      tryAgain: 'Try again',
      remove: 'Remove',
    },

    number: {
      limit: 'Spending limit in dollars',
      limitBefore: 'At most $',
      turns: 'Turns per step',
      turnsBefore: 'At most',
      turnsAfter: 'turns per step',
      set: 'Set',
      noLimit: 'No limit',
      cancel: 'Cancel',
      limitHint: 'Then the next agent takes over.',
      limitBlank: 'Type an amount, or choose “No limit”.',
      turnsHint: 'A whole number, 1 or more.',
      limitShared: 'Counts every round on this login, for all its agents.',
    },

    trouble: {
      twiceCli: (n: number) => `Already in the list as number ${n}. Pick another model or login.`,
      twiceApi: (n: number) => `Already in the list as number ${n}. Pick another model.`,
      limitMissing: (n: number) =>
        `Needs a limit too: it uses the same login as number ${n}, and that limit counts every round on the login.`,
      limitTooLow: 'Type an amount above $0.',
      use: (usd: string) => `Use ${usd} here too`,
    },

    foot: {
      saved: 'Saved.',
      unsaved: 'Not saved yet.',
      refused: 'Not saved.',
      fix: 'Fix the marked agent first.',
      moved: 'The list was changed elsewhere meanwhile. Save puts yours in its place.',
      save: 'Save',
      undo: 'Undo changes',
      counts: (round: number) => `Counts from round ${round} on.`,
      stays: (round: number, name: string) =>
        `Round ${round} stays with ${name} as long as that can work.`,
      goesOnWith: (round: number, name: string) =>
        `Round ${round} goes on with ${name} if that can work, else with the first that can.`,
      goesOn: (round: number) => `Round ${round} goes on with the first that can work.`,
      onceStarted: 'Counts once you start the loop again.',
      atOnce: 'The loop goes on at once with the first that can work.',
      onceBack: 'The loop goes on as soon as one of them can work.',
      nextRound: (round: number) =>
        `Round ${round} ends, its work kept, and the next round starts at once.`,
    },
  },

  rounds: {
    title: 'Rounds',
    none: 'None yet.',
    noneBefore: 'None yet. Round 1 starts by itself once the starting point is read.',
    done: (done: number, kept: number) => `${done} done · ${kept} kept`,
    donePaused: (done: string, paused: number) => `${done} · ${paused} paused`,
    all: 'All',
    kept: 'Kept',
    line: (round: string, why: string) => `${round} · ${why}`,
    repairing: (round: string, repairs: string) => `${round} · ${repairs}`,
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
    faultBody: (why: string, kept: string) => `${why} ${kept}`,
    nothingLost: 'Nothing kept was lost.',
    noAgent: 'No agent can work',
    noAgentBody: (whys: string, agents: number, kept: string) =>
      `${whys} Fix ${agents === 1 ? 'it' : 'one of them'}, then press Go on. ${kept}`,
    checkoutBehind: 'Your checkout did not follow',
    moved: 'The kept changes no longer hold',
    movedBody: (why: string) =>
      `The project changed since they were measured: ${why}. Going on drops these changes and starts from the project as it is now.`,
    budget: 'The budget is spent',
    budgetBody: (spent: string, budget: string, next: string) => `${spent} of ${budget}. ${next}`,
    nextRound: 'The next round starts once you add budget.',
    add: (usd: string) => `Add ${usd}`,
    reached: (value: string) => `Target reached: ${value}`,
    reachedBody: 'The loop stopped by itself. Everything it kept is signed off.',
    newLoop: 'New loop',
  },

  paused: {
    pill: 'Paused',
    budgetSpent: 'The budget is spent',
    at: (step: string) => `paused at ${step}`,
    line: (round: string, step: string) => `${round} is paused at ${step}`,
    lineOn: (line: string, when: string) => `${line}. It goes on from there ${when}.`,
    lineKept: (line: string) => `${line}. Its work is kept.`,
    stopped: (round: string, step: string, when?: string) =>
      `${round} stopped at ${step} and goes on from there${when ? ` ${when}` : ''}.`,
    here: (when: string) => `It goes on from here ${when}.`,
    there: (step: string, when: string) => `Stopped at ${step}. It goes on from there ${when}.`,
    note: (step: string, when: string) => `Its work is kept. It goes on from ${step} ${when}.`,
    kept: 'Its work is kept.',
    endsToo: (round: string) =>
      `${round} was built on them and ends too. Its work stays on record.`,
    endsHere:
      'It was built on changes that no longer hold, and ends with them. Its work stays on record.',
    ended: 'It ended with the changes it was built on. Its work stays on record.',
    when: {
      budget: 'once you add budget',
      agent: 'once an agent can work',
      goOn: 'once you press Go on',
      again: 'once you start the loop again',
      soon: 'in a moment',
      afterSignOff: (rest?: string) =>
        rest ? `after your sign-off, ${rest}` : 'after your sign-off',
    },
  },

  round: {
    earlier: 'Earlier round',
    later: 'Later round',
    close: 'Close',
    notMeasured: 'Not measured',
    notMeasuredYet: 'Not measured yet',
    agents: (count: number) => `${counted(count, 'agent')} worked on it`,
    agentUsed: (name: string, cost: string) => `${name}: ${cost}`,
    agentsInOrder: (names: readonly string[]) => names.join(', then '),
    why: 'Why',
    notReached: 'not reached',
    failed: 'failed',
    notFinished: 'not finished',
    paused: 'paused',
    toCome: 'still to come',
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
    repairedBy: (round: string) => `Taken off again. ${round} goes on from its work.`,
    mayBeRepaired: 'Taken off again. A later round may go on from its work.',
    passedOver: (why: string) => `Taken off again. No round goes on from its work: ${why}.`,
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
    paused: (needs: string) =>
      `It was built on these changes. Approve, and it goes on from there${needs}. Reject, and it ends; its work stays on record.`,
    pausedRejected: (round: string) =>
      `${round} was built on these changes and ends too. Its work stays on record.`,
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
    budgetTooLow: 'Type an amount above $0.',
    button: 'Start loop',
    starting: 'Starting…',
    back: 'Back',
  },

  nav: {
    needs: '1 loop needs you',
    working: 'The loop is working',
    waiting: 'The loop waits',
  },
} as const
