import type {
  GoalAgentView,
  GoalLoopAnswer,
  GoalLoopSignOffView,
  GoalLoopView,
  GoalRoundPause,
  GoalRoundStepName,
  GoalRoundView,
  GoalShownItem,
  GoalSummary,
  ProcessRun,
} from 'thefactory-tools/types'
import type { GitDiffSummary } from '../../headless/api/generated/types.gen'
import {
  FAKE_GOAL_GUARD_TESTS,
  FAKE_GOAL_ID,
  FAKE_GOAL_LOOP_ID,
  FAKE_GOAL_LOOP_LIMITS_SHOWN,
  FAKE_GOAL_LOOP_SCENES,
  FAKE_GOAL_LOOP_TEXT as TEXT,
  FAKE_GOAL_PLACE_ID,
  FAKE_GOAL_TEST_FILE,
  FAKE_GOAL_TESTS,
  FAKE_GOAL_TURN_LIMIT,
} from './goalLoopConstants'
import { fakeGoalLoopDiff } from './goalLoopDiffs'
import {
  fakeGoalAgentAt,
  fakeGoalRoundStepsOf,
  fakeGoalStepDetail,
  fakeGoalSteps,
  fakeGoalStepsAt,
  fakeGoalStepsGoingOn,
  fakeGoalStepsMeasuredBy,
  fakeGoalStepsUsd,
  type FakeGoalTimes,
} from './goalLoopSteps'
import { withFakeGoalTallies } from './goalLoopTallies'
import { canFakeGoalAgentWork, fakeGoalAgentName, sharesFakeGoalLimit } from './goalLoopAgents'
import { API_CONFIG } from './models'
import { FAKE_PROJECT_ID } from './projects'

export type FakeGoalLoopSceneId = (typeof FAKE_GOAL_LOOP_SCENES)[number]

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

/** The sample loop's first day is day 0, and the scene is seen on day 10.58. */
const SEEN_ON_DAY = 10.58
const BEGAN_ON_DAY = 0.4
const LOOKED_ON_DAY = 9.67
/** How long the round at work is at it: while it builds, waits for its checks, and is measured. */
const BUILDS_FOR_MS = 12 * MIN
const CHECKS_FOR_MS = 34 * MIN
const LIVE_FOR_MS = 46 * MIN
const REVIEWS_FOR_MS = 36 * MIN + 20_000
/** Two minutes of install, then the counted tests, then nine minutes of all of them. */
const READS_FOR_MS = 11 * MIN + 13_000
const CONFIRMS_FOR_MS = 25 * MIN
/** The sign-off has waited this long. */
const ASKED_FOR_MS = 290 * MIN
/** A limit that opens at a moment its plan named, and one that is only tried again. */
const LIMIT_LEFT_MS = 70 * MIN
const NEXT_TRY_MS = 30 * MIN
/** What of a round's cost is an estimate, where some is. */
const ESTIMATED_USD = 2.1

const MEASURE = 'Counted tests failing'
const NAME = 'What breaks?'
const START = FAKE_GOAL_TESTS.length
const TARGET = 0

const TURN_LIMIT = { limitTurns: true, maxTurns: FAKE_GOAL_TURN_LIMIT }

const API_AGENT: GoalAgentView = {
  runner: 'api',
  llmConfigId: API_CONFIG.id,
  provider: API_CONFIG.provider,
  model: API_CONFIG.model,
  turnLimit: TURN_LIMIT,
  name: TEXT.apiAgent(API_CONFIG.model),
  spentUsd: 0,
}

const CLI_AGENT: GoalAgentView = {
  runner: 'cli',
  cli: 'claude-code',
  authCredentialId: 'cli-1',
  model: 'claude-opus-5-5',
  turnLimit: TURN_LIMIT,
  name: 'Claude Code · opus-5.5',
  spentUsd: 0,
}

const onCli = (
  cli: string,
  authCredentialId: string,
  model: string,
  more: Partial<GoalAgentView> = {},
): GoalAgentView => {
  const agent = { runner: 'cli', cli, authCredentialId, model } as const
  return { ...agent, turnLimit: TURN_LIMIT, name: fakeGoalAgentName(agent), spentUsd: 0, ...more }
}

/** The list of the sample loop with several agents, in its order. */
const FOUR_AGENTS: readonly GoalAgentView[] = [
  onCli('antigravity', 'cli-4', 'gemini-4-hydrogen-medium'),
  onCli('codex', 'cli-3', 'gpt-5.3-codex'),
  onCli('cursor-agent', 'cli-2', 'composer-2.5', { spendCapUsd: 100 }),
  API_AGENT,
]

/** Which of them worked on a sample round: the first one, but for these. */
const ROUNDS_OF_OTHERS: Readonly<Record<number, number>> = { 12: 2, 13: 1, 14: 1 }

/** The scenes of a loop with that list. */
const WITH_FOUR: readonly FakeGoalLoopSceneId[] = ['agents', 'agents-away', 'handed-on']

/** What the first agent used of round 13 before the second went on with it, and how much of that is an estimate. */
const HANDED_ON = { round: 13, costUsd: 7.9, estimatedUsd: 0.6 }
/** What it used of round 16, nine minutes of its build. */
const HANDED_ON_NOW_USD = 3.08

/** What the first agent used of round 1 before its plan was used up, a few seconds in. */
const GAVE_UP_USD = 0.1
/** What a loop that has only begun may use, and how long it read its start before. */
const BEGUN = { budgetUsd: 150, readForMs: 23 * MIN }

/** The model of an agent, as its rounds and its loop name it. */
export const fakeGoalAgentModel = ({
  runner,
  cli,
  model,
}: Pick<GoalAgentView, 'runner' | 'cli' | 'model'>): GoalLoopView['agent'] => ({
  runner,
  ...(cli ? { cli } : {}),
  ...(model ? { model } : {}),
})

const STEP_NAMES: readonly GoalRoundStepName[] = ['Build', 'Checks', 'Review', 'Measure', 'Verdict']

/** One round of the sample loop: its end in days, its number after it, and how long and how dear it was. */
type Sample = {
  day: number
  result: 'kept' | 'dropped' | 'void'
  after?: number
  tried: string
  why: string
  hours: number
  usd: number
  /** Where it got to when it was never measured. */
  reached?: GoalRoundStepName
  /** Taken off for the host's own fault: that step is the one that failed. */
  failed?: true
  /** How many tests that passed it broke. */
  broken?: number
  /** The round before whose work it goes on from. */
  repairs?: number
}

const kept = (
  day: number,
  after: number,
  gain: number,
  tried: string,
  hours: number,
  usd: number,
): Sample => ({ day, result: 'kept', after, tried, why: TEXT.fewerFailing(gain), hours, usd })

const dropped = (
  day: number,
  after: number,
  tried: string,
  why: string,
  hours: number,
  usd: number,
): Sample => ({ day, result: 'dropped', after, tried, why, hours, usd })

const SAMPLES: readonly Sample[] = [
  kept(0.9, 29, 2, 'Link default exports to their files', 1.2, 17.2),
  dropped(1.5, 29, 'Follow re-exports twice', TEXT.noGain, 1.1, 14.9),
  kept(2.2, 26, 3, 'Read calls inside object literals', 1.3, 19.8),
  dropped(3.1, 25, 'List callers through default arguments', TEXT.gainTooSmall(1, 2), 1.1, 16.5),
  kept(3.9, 24, 2, 'Resolve imports through index files', 1.3, 20.7),
  {
    day: 4.4,
    result: 'dropped',
    tried: 'Parse decorators with a new package',
    why: TEXT.notBuilt('needed a new package'),
    hours: 0.6,
    usd: 7.8,
    reached: 'Build',
  },
  kept(5.2, 21, 3, 'Link a subclass to the methods it overrides', 1.3, 21.8),
  {
    ...dropped(5.8, 19, 'Treat every string as a possible path', TEXT.damage(3), 1.4, 20.8),
    broken: 3,
  },
  kept(6.4, 19, 2, 'Keep links that cross a package border', 1.3, 18.2),
  {
    day: 7.1,
    result: 'void',
    tried: 'Read JSON imports as links',
    why: TEXT.reportMissing,
    hours: 1,
    usd: 15.3,
    reached: 'Measure',
    failed: true,
  },
  kept(7.7, 17, 2, 'Follow calls through object spread', 1.2, 18.6),
  {
    day: 8.5,
    result: 'dropped',
    tried: 'Accept symbol names with a file prefix',
    why: TEXT.path('test/samples/names.ts'),
    hours: 0.8,
    usd: 11.6,
    reached: 'Checks',
  },
  kept(9.3, 15, 2, 'Follow dynamic imports with a fixed path', 1.3, 20.1),
  dropped(9.9, 15, 'Merge double links before counting', TEXT.noGain, 1.2, 15),
  kept(10.35, 12, 3, 'Add links for functions passed as arguments', 1, 19.7),
]

const TO_THE_TARGET: readonly Sample[] = [
  kept(10.4, 8, 4, 'Follow callbacks stored on a class', 1.1, 18.2),
  kept(10.46, 3, 5, 'Link getters to the fields they read', 1.2, 19.1),
  kept(10.52, 0, 3, 'Read links out of type-only imports', 1.1, 17.7),
]

/** It repaired four tests and broke one, so the next round goes on from its work. */
const NEAR_MISS: Sample = {
  ...dropped(10.47, 8, 'Follow callbacks stored on a class', TEXT.damage(1), 1.1, 18.2),
  broken: 1,
}
const REPAIR_TRIED = 'Link a callback only inside its own class'
const REPAIR: Sample = { ...kept(10.53, 8, 4, REPAIR_TRIED, 1.2, 14.6), repairs: 16 }

const WITHOUT_A_KEEP: readonly Sample[] = [
  dropped(10.4, 12, 'Follow callbacks stored on a class', TEXT.noGain, 1.1, 18.2),
  dropped(10.46, 11, 'Link getters to the fields they read', TEXT.gainTooSmall(1, 2), 1.2, 19.1),
  {
    ...dropped(10.52, 10, 'Guess links from file names', TEXT.damage(4), 1.1, 17.7),
    broken: 4,
  },
]

/** An agent that could not go on built for so long, and has been away for so long. */
const CUT_OFF = { forMs: 26 * MIN, agoMs: 18 * MIN }
/** The budget was used up so far into a round's review, or into its build. */
const SPENT_AT_REVIEW_MS = 35.8 * MIN
const SPENT_AT_BUILD_MS = 8 * MIN

/** When the last sample round ended in the scenes that go on from it at once. */
const LAST_ENDED_ON_DAY: Partial<Record<FakeGoalLoopSceneId, number>> = {
  building: 10.57,
  'agent-away': 10.57,
  agents: 10.57,
  'agents-away': 10.54,
  'handed-on': 10.56,
  'needs-paused': 10.32,
  working: 10.547,
  machine: 10.553,
  limit: 10.54,
  'next-try': 10.54,
  'no-agent': 10.54,
  confirm: 10.562,
}

const AFTER_THE_SAMPLES: Partial<Record<FakeGoalLoopSceneId, readonly Sample[]>> = {
  reached: TO_THE_TARGET,
  ended: WITHOUT_A_KEEP,
  repairing: [NEAR_MISS],
  repaired: [NEAR_MISS, REPAIR],
}

/** What the rounds after the sample ones try, by number; the later ones go round again. */
const NEXT_TRIED: readonly string[] = [
  'Follow callbacks stored on a class',
  'Link getters to the fields they read',
  'Read links out of type-only imports',
  'Link a generated client to its schema',
]

const REVIEWS: Readonly<Record<number, string>> = {
  9: 'A real repair: every link that crosses a package border is kept, whatever the package is called.',
  11: 'General. The changed unit test now expects the extra caller, which is right.',
  13: 'A real repair. Imports with a computed path are still left out, and the document says so.',
  15: 'General: any function passed as an argument is linked, not only the ones in these tests. Look at the higher limit.',
}
const REVIEW_KEPT = 'A real repair: it holds for any project, not only for the ones in these tests.'
const REVIEW_DROPPED = 'General code, nothing written for these tests. The measurement decides.'
const REVIEW_PASTED =
  'The links for passed functions are general. One line answers for a single function by its name: read it before you decide.'

const SHOWN: Readonly<Record<number, readonly GoalShownItem[]>> = {
  11: [
    {
      kind: 'watched-file',
      path: 'src/graph/callDependencies.ts',
      text: TEXT.watchedFile('src/graph/callDependencies.ts'),
    },
  ],
  13: [
    {
      kind: 'documentation',
      path: 'docs/architecture.md',
      text: TEXT.documentation('docs/architecture.md'),
    },
  ],
  15: [
    {
      kind: 'limit',
      path: 'src/graph/graphConstants.ts',
      line: 10,
      text: TEXT.limit('MAX_LINK_DEPTH = 6', 'MAX_LINK_DEPTH = 8'),
    },
    {
      kind: 'unit-test-weakened',
      path: 'src/graph/affectedSubgraph.test.ts',
      text: TEXT.fewerExpectations('src/graph/affectedSubgraph.test.ts', 2, 1),
    },
  ],
}

const PASTED_SHOWN: readonly GoalShownItem[] = [
  {
    kind: 'expected-value',
    path: 'src/graph/affectedSubgraph.ts',
    line: 132,
    text: TEXT.expectedValue('billing/invoiceTotals.ts'),
  },
  {
    kind: 'fixture-name',
    path: 'src/graph/affectedSubgraph.ts',
    line: 132,
    text: TEXT.fixtureName('formatInvoice'),
  },
]

/** The scenes whose loop works with a CLI: only a plan has a limit that opens again. */
const BY_CLI: readonly FakeGoalLoopSceneId[] = ['machine', 'limit', 'next-try', 'no-agent']

/** The scenes whose newest batch waits for its sign-off, or no longer holds: rounds 11 to 15. */
const WITH_OPEN_BATCH: readonly FakeGoalLoopSceneId[] = [
  'confirm',
  'bring-in',
  'between',
  'needs',
  'needs-pasted',
  'not-brought-in',
  'checkout-behind',
  'not-confirmed',
]

/** Three kept rounds end a batch: 1 to 5, 6 to 11, 12 to 16. An open one from round 11 on had its budget raised at round 10. */
function batchOf(scene: FakeGoalLoopSceneId, n: number): number {
  if (n <= 5) return 1
  if (n <= (WITH_OPEN_BATCH.includes(scene) ? 10 : 11)) return 2
  return scene === 'reached' && n > 16 ? 4 : 3
}

const testId = (name: string): string => `${FAKE_GOAL_TEST_FILE} › ${name}`

/** A commit of the sample loop: a number written as one, so that nothing takes it for a real one. */
export const fakeGoalCommit = (n: number): string => `fa4e${String(n).padStart(36, '0')}`

const DEV_COMMIT = fakeGoalCommit(900)
const CONFIRMED_COMMIT = fakeGoalCommit(903)

/** The last kept round before this one: its commit is what the round was cut from. */
function keptBefore(rounds: readonly GoalRoundView[], n: number): string {
  const last = rounds.filter((round) => round.n < n && round.result === 'kept').pop()
  return last?.commit ?? fakeGoalCommit(0)
}

const at = (now: number, day: number): number => Math.round(now - (SEEN_ON_DAY - day) * DAY)

/**
 * The steps of a round that ended, as the tools give them: whatever ended has
 * its verdict, one dropped before it was measured never reached its
 * measurement, and only a step that itself failed is bad.
 */
function endedSteps(reached?: GoalRoundStepName, failed = false): GoalRoundView['steps'] {
  const stop = reached ? STEP_NAMES.indexOf(reached) : STEP_NAMES.length
  return STEP_NAMES.map((name, i) => {
    if (name === 'Verdict' || i < stop) return { name, state: 'done' }
    if (i > stop) return { name, state: 'off' }
    return { name, state: failed ? 'bad' : name === 'Measure' ? 'off' : 'done' }
  })
}

/** The round of a loop that stands still, and the step it goes on from. */
export function fakeGoalPausedRound({ rounds }: GoalLoopView) {
  const round = rounds.find(({ paused, result }) => paused && !result)
  const step = round?.steps.find(({ state }) => state === 'paused')?.name
  return round && step ? { round, step } : undefined
}

/** A loop whose round in progress stands still, its work kept; nothing of it is at work. */
export function fakeGoalRoundPaused(loop: GoalLoopView, paused: GoalRoundPause): GoalLoopView {
  const { live: _live, work: _work, signOffIn: _signOffIn, ...rest } = loop
  return {
    ...rest,
    rounds: loop.rounds.map((round) => {
      if (round.result) return round
      const steps = round.steps.map((step) =>
        step.state === 'now' ? { ...step, state: 'paused' as const } : step,
      )
      const hasCommit = steps[0]?.state === 'done'
      return { ...round, paused, steps, ...(hasCommit ? { commit: fakeGoalCommit(round.n) } : {}) }
    }),
  }
}

/** A loop stopped by the person, its round in progress kept where it stands. */
export function fakeGoalLoopStopped(loop: GoalLoopView, now: number): GoalLoopView {
  const { waits: _waits, ...rest } = loop
  const paused = { cause: 'stopped', why: TEXT.stopped, since: now } as const
  return {
    ...fakeGoalRoundPaused(rest, paused),
    state: 'stopped',
    line: TEXT.endedStopped,
  }
}

/** A loop whose budget is used up: it waits for more, its round in progress kept where it stands. */
export function fakeGoalLoopOutOfBudget(loop: GoalLoopView, since: number): GoalLoopView {
  const next = fakeGoalRoundPaused(loop, { cause: 'spent', why: TEXT.spent, since })
  const paused = fakeGoalPausedRound(next)
  const text = paused ? TEXT.waitBudgetAt(paused.round.n, paused.step) : TEXT.waitBudget
  const waits = { kind: 'budget', text, since } as const
  return {
    ...next,
    state: 'budget',
    line: text,
    waits: { ...waits, ...(paused ? { round: paused.round.n } : {}) },
  }
}

/** A loop with its paused round over, because the kept changes it was built on are given up. */
export function fakeGoalRoundGivenUp(loop: GoalLoopView, why: string, now: number): GoalLoopView {
  const held = fakeGoalPausedRound(loop)
  if (!held) return loop
  const { paused: _paused, ...round } = held.round
  const steps = round.steps.map(({ name, state }): GoalRoundView['steps'][number] => ({
    name,
    state: name === 'Verdict' ? 'done' : state === 'paused' ? 'bad' : state,
  }))
  const over = { ...round, result: 'void', cause: 'rejected', why, endedAt: now, steps } as const
  return { ...loop, rounds: loop.rounds.map((of) => (of === held.round ? over : of)) }
}

const isOfModel = (agent: GoalAgentView, { runner, cli, model }: GoalLoopView['agent']): boolean =>
  agent.runner === runner && agent.cli === cli && agent.model === model

/** A loop with its paused round at work again since `since`: with its own agent while that can work, else with the next one. */
export function fakeGoalRoundGoingOn(
  loop: GoalLoopView,
  { since, now }: { since: number; now: number },
): GoalLoopView {
  const held = fakeGoalPausedRound(loop)
  if (!held) return loop
  const { paused: _paused, ...round } = held.round
  const { waits: _waits, line: _line, ...rest } = loop
  const own = loop.agents.findIndex((agent) => isOfModel(agent, round.agent))
  const stays = own >= 0 && canFakeGoalAgentWork(loop.agents[own]!, since)
  const agentAt = stays ? own : agentToWork(loop, since)
  const agent = fakeGoalAgentModel(loop.agents[agentAt]!)
  const before = (round.earlier ?? []).reduce((sum, share) => sum + share.costUsd, 0)
  const share = { agent: round.agent, costUsd: toCents(round.costUsd - before) }
  const isHandedOn = !stays && share.costUsd > 0
  const { startedAt, costUsd: usedUsd } = round
  const steps = fakeGoalStepsGoingOn(STEP_NAMES, held.step, { startedAt, since, usedUsd })
  const next = {
    ...round,
    agent,
    ...(isHandedOn ? { earlier: [...(round.earlier ?? []), share] } : {}),
  }
  return fakeGoalLoopOnClock(
    {
      ...rest,
      state: 'working',
      agent,
      rounds: loop.rounds.map((of) => (of === held.round ? next : of)),
      signOffIn: signOffInOf(loop.rounds, round.batch),
      work: { at: 'round', round: round.n, since: startedAt, steps },
      live: {
        ...{ round: round.n, step: held.step, detail: TEXT.starting, since },
        ...{ costUsd: usedUsd, runId: round.runId, agentAt },
      },
    },
    now,
  )
}

/** A loop with the kept rounds of its newest batch signed off and in the project. */
export function fakeGoalBatchBroughtIn(loop: GoalLoopView): GoalLoopView {
  const batch = Math.max(...loop.rounds.map((round) => round.batch))
  return {
    ...loop,
    rounds: loop.rounds.map((round) =>
      round.batch === batch && round.result === 'kept' ? { ...round, broughtIn: true } : round,
    ),
  }
}

/** A loop with the kept rounds of its newest batch taken off, back at the number the batch began with. */
export function fakeGoalBatchTakenOff(loop: GoalLoopView, why: string): GoalLoopView {
  const batch = Math.max(...loop.rounds.map((round) => round.batch))
  const off = loop.rounds.filter((round) => round.batch === batch && round.result === 'kept')
  return {
    ...loop,
    now: off[0]?.before ?? loop.now,
    rounds: loop.rounds.map((round) =>
      off.includes(round) ? { ...round, result: 'dropped', why } : round,
    ),
  }
}

function sampleRounds(scene: FakeGoalLoopSceneId, now: number): GoalRoundView[] {
  const lastDay = LAST_ENDED_ON_DAY[scene]
  const own = SAMPLES.map((sample, i) =>
    lastDay && i === SAMPLES.length - 1 ? { ...sample, day: lastDay } : sample,
  )
  const samples = [...own, ...(AFTER_THE_SAMPLES[scene] ?? [])]
  const one = BY_CLI.includes(scene) ? CLI_AGENT : API_AGENT
  const isHandedOn = (n: number) => scene === 'handed-on' && n === HANDED_ON.round
  const { costUsd, estimatedUsd } = HANDED_ON
  const share = { agent: fakeGoalAgentModel(FOUR_AGENTS[0]!), costUsd, estimatedUsd }
  const agentOf = (n: number) =>
    fakeGoalAgentModel(WITH_FOUR.includes(scene) ? FOUR_AGENTS[ROUNDS_OF_OTHERS[n] ?? 0]! : one)
  const rounds: GoalRoundView[] = []
  let before = START
  for (const [i, sample] of samples.entries()) {
    const n = i + 1
    const { after } = sample
    const pasted = scene === 'needs-pasted' && n === 15
    rounds.push({
      n,
      batch: batchOf(scene, n),
      runId: `fake-goal-round-${n}`,
      agent: agentOf(n),
      ...(isHandedOn(n) ? { earlier: [share], estimatedUsd } : {}),
      result: sample.result,
      tried: sample.tried,
      why: sample.why,
      startedAt: at(now, sample.day) - Math.round(sample.hours * HOUR),
      endedAt: at(now, sample.day),
      costUsd: sample.usd,
      before,
      ...(after !== undefined ? { after } : {}),
      steps: endedSteps(sample.reached, sample.failed),
      repaired:
        after === undefined ? [] : FAKE_GOAL_TESTS.slice(START - before, START - after).map(testId),
      lost: FAKE_GOAL_GUARD_TESTS.slice(0, sample.broken ?? 0).map((id, j) => ({
        id,
        now: j === 2 ? 'missing' : 'failed',
      })),
      unstable: n === 13 ? ['test/samples/search.test.ts › ranks the exact file first'] : [],
      shownFirst: [...(pasted ? PASTED_SHOWN : []), ...(SHOWN[n] ?? [])],
      ...(after !== undefined
        ? {
            review: {
              approved: true,
              text: pasted
                ? REVIEW_PASTED
                : sample.result === 'kept'
                  ? (REVIEWS[n] ?? REVIEW_KEPT)
                  : REVIEW_DROPPED,
            },
          }
        : {}),
      ...(sample.repairs === undefined ? {} : { repairs: sample.repairs }),
      broughtIn: sample.result === 'kept' && batchOf(scene, n) < batchOf(scene, samples.length),
      from: keptBefore(rounds, n),
      ...(sample.reached === 'Build' ? {} : { commit: fakeGoalCommit(n) }),
    })
    if (sample.result === 'kept' && after !== undefined) before = after
  }
  return rounds
}

/** What a batch of the sample goal still lacks for a sign-off. */
function signOffInOf(rounds: readonly GoalRoundView[], batch: number): GoalLoopView['signOffIn'] {
  const own = rounds.filter((round) => round.batch === batch)
  const kept = own.filter((round) => round.result === 'kept').length
  const counted = own.filter((round) => round.result && round.result !== 'void').length
  return { kept: Math.max(0, 3 - kept), rounds: Math.max(0, 8 - counted) }
}

const nextTried = ({ n, repairs }: GoalRoundView): string =>
  repairs !== undefined
    ? REPAIR_TRIED
    : NEXT_TRIED[(n - SAMPLES.length - 1 + NEXT_TRIED.length * 4) % NEXT_TRIED.length]!

/** The place of the first agent of the list that can work. */
const agentToWork = ({ agents }: GoalLoopView, now: number): number =>
  Math.max(
    0,
    agents.findIndex((agent) => canFakeGoalAgentWork(agent, now)),
  )

/** The earlier times a round is held against: those of the rounds before, or in the first one the reading's. */
const timesOf = ({ rounds }: GoalLoopView): FakeGoalTimes =>
  rounds.some((round) => round.result) ? 'all' : 'reading'

/** A loop with its next round at work since `startedAt`, in the batch given and on the work of the round it repairs, as far as it comes by `now`. */
export function fakeGoalLoopWithRound(
  loop: GoalLoopView,
  batch: number,
  { startedAt, now, repairs }: { startedAt: number; now: number; repairs?: number },
): GoalLoopView {
  const n = Math.max(0, ...loop.rounds.map((round) => round.n)) + 1
  const runId = `fake-goal-round-${n}`
  const { waits: _waits, line: _line, live: _live, ...rest } = loop
  const steps = fakeGoalSteps(STEP_NAMES, startedAt, timesOf(loop))
  const round: GoalRoundView = {
    n,
    batch,
    runId,
    agent: fakeGoalAgentModel(loop.agents[agentToWork(loop, startedAt)]!),
    tried: '',
    why: '',
    startedAt,
    costUsd: 0,
    before: loop.now ?? START,
    steps: [],
    repaired: [],
    lost: [],
    unstable: [],
    shownFirst: [],
    ...(repairs === undefined ? {} : { repairs }),
    broughtIn: false,
    from: keptBefore(loop.rounds, n),
  }
  return fakeGoalLoopOnClock(
    {
      ...rest,
      state: 'working',
      agent: round.agent,
      rounds: [...loop.rounds, round],
      signOffIn: signOffInOf(loop.rounds, batch),
      work: { at: 'round', round: n, since: startedAt, steps },
    },
    now,
  )
}

/** A loop that has not read its start: the install at work since `startedAt`, as far as it comes by `now`. */
export function fakeGoalLoopInstalling(
  loop: GoalLoopView,
  { startedAt, now, isKnown }: { startedAt: number; now: number; isKnown: boolean },
): GoalLoopView {
  const steps = fakeGoalSteps(['install', 'read-base'], startedAt, isKnown ? 'reading' : 'none')
  return fakeGoalLoopOnClock(
    { ...loop, signOffIn: signOffInOf([], 1), work: { at: 'start', since: startedAt, steps } },
    now,
  )
}

const toCents = (usd: number): number => Math.round(usd * 100) / 100

function roundOnClock(loop: GoalLoopView, work: Work, now: number): GoalLoopView {
  const round = loop.rounds.find(({ n }) => n === work.round)!
  const { steps } = fakeGoalStepsAt(work.steps, now, timesOf(loop))
  const step = steps.find(({ state }) => state === 'now')!
  const costUsd = fakeGoalStepsUsd(steps, now)
  const agentAt = loop.live ? loop.live.agentAt : agentToWork(loop, round.startedAt)
  const atWork = agentAt === undefined ? undefined : loop.agents[agentAt]
  const agent = fakeGoalAgentAt(atWork?.name ?? fakeGoalAgentName(round.agent), step, now)
  const tried = step.name === 'Build' ? '' : nextTried(round)
  const { agent: _agent, ...rest } = work
  const next: GoalLoopView = {
    ...loop,
    spentUsd: toCents(loop.spentUsd + costUsd - round.costUsd),
    agents: loop.agents.map((of) =>
      atWork && sharesFakeGoalLimit(of, atWork)
        ? { ...of, spentUsd: toCents(of.spentUsd + costUsd - round.costUsd) }
        : of,
    ),
    rounds: loop.rounds.map((r) =>
      r === round ? { ...r, tried, costUsd, steps: fakeGoalRoundStepsOf(steps) } : r,
    ),
    work: { ...rest, steps, ...(agent ? { agent } : {}) },
    live: {
      round: round.n,
      step: step.name as GoalRoundStepName,
      detail: fakeGoalStepDetail(step, now),
      since: step.startedAt ?? round.startedAt,
      costUsd,
      ...(tried ? { tried } : {}),
      runId: round.runId,
      ...(agentAt === undefined ? {} : { agentAt }),
    },
  }
  return agent && next.spentUsd >= next.budgetUsd ? fakeGoalLoopOutOfBudget(next, now) : next
}

type Work = NonNullable<GoalLoopView['work']>

/**
 * A loop as it is once the clock reads `now`: its steps, runs and turns go on in
 * their usual times, the starting point leads into round 1, the kept rounds
 * measured together into the sign-off, the end of a limit into the round that
 * waited for it, and the last of the budget into a wait for more. A loop that
 * waits for anything else stays as it is.
 */
export function fakeGoalLoopOnClock(loop: GoalLoopView, now: number): GoalLoopView {
  const { state, work, waits } = loop
  if (state === 'needs' && waits?.until !== undefined && now >= waits.until) {
    if (fakeGoalPausedRound(loop)) return fakeGoalRoundGoingOn(loop, { since: waits.until, now })
    const batch = Math.max(1, ...loop.rounds.map((round) => round.batch))
    return fakeGoalLoopWithRound(loop, batch, { startedAt: waits.until, now })
  }
  if (state !== 'working' || !work || work.machine) return loop
  if (work.at === 'round') return roundOnClock(loop, work, now)
  if (work.at !== 'start' && work.at !== 'confirm') return loop
  const times = work.steps.some((step) => step.usual) ? 'reading' : 'none'
  const { steps, endedAt } = fakeGoalStepsAt(work.steps, now, times)
  if (endedAt === undefined) return { ...loop, work: { ...work, steps } }
  if (work.at === 'start') {
    const read = { ...loop, start: START, now: START }
    return fakeGoalLoopWithRound(read, 1, { startedAt: endedAt, now })
  }
  return atSignOff({ ...loop, work: { ...work, steps } }, endedAt)
}

/** A loop whose newest batch is measured and waits for its sign-off since `since`. */
function atSignOff(loop: GoalLoopView, since: number): GoalLoopView {
  const { signOffIn: _signOffIn, ...rest } = loop
  const signOff = signOffOf(loop.rounds, since)
  const text = TEXT.waitSignOff(signOff.batch)
  const { paused } = signOff
  return {
    ...rest,
    state: 'needs',
    line: text,
    waits: {
      ...{ kind: 'sign-off', text, since, signOff },
      ...(paused === undefined ? {} : { round: paused }),
    },
    work: { at: 'sign-off', since, steps: loop.work?.steps ?? [] },
  }
}

function signOffOf(rounds: readonly GoalRoundView[], at: number): GoalLoopSignOffView {
  const batch = Math.max(...rounds.map((round) => round.batch))
  const own = rounds.filter((round) => round.batch === batch)
  const keptRounds = own.filter((round) => round.result === 'kept')
  const items = keptRounds.flatMap((round) => round.shownFirst)
  const paused = rounds.find((round) => round.paused && !round.result)?.n
  const isPasted = (item: GoalShownItem) =>
    item.kind === 'expected-value' || item.kind === 'fixture-name'
  return {
    batch,
    before: keptRounds[0]!.before,
    after: keptRounds[keptRounds.length - 1]!.after!,
    rounds: keptRounds.map((round) => round.n),
    dropped: own.filter((round) => round.result === 'dropped').map((round) => round.n),
    ...(paused === undefined ? {} : { paused }),
    confirmation: {
      devSha: DEV_COMMIT,
      commit: CONFIRMED_COMMIT,
      checks: [
        { id: 'types', label: 'Type check', passed: true, summary: 'No errors.' },
        { id: 'unit', label: 'Unit tests', passed: true, summary: 'All passed.' },
      ],
      compared:
        '2 of 3 sample projects changed: the shop names 14 more callers, the mail service names 3 fewer.',
      at,
    },
    unstable: ['test/samples/search.test.ts › ranks the exact file first'],
    shownFirst: [...items.filter(isPasted), ...items.filter((item) => !isPasted(item))],
    ignored: ['test/samples/speed.test.ts › builds a large map in time'],
    limits: [...FAKE_GOAL_LOOP_LIMITS_SHOWN],
  }
}

/** The approved goals of the project the sample loop is on; the first number only once a loop read it. */
export function fakeGoals(now: number, start?: number): GoalSummary[] {
  return [
    {
      id: FAKE_GOAL_ID,
      version: 1,
      name: NAME,
      line: TEXT.line(MEASURE, start, TARGET),
      approvedAt: at(now, 0.3),
    },
    {
      id: FAKE_GOAL_PLACE_ID,
      version: 2,
      name: 'Where does it go?',
      line: TEXT.line(MEASURE, undefined, 4),
      approvedAt: at(now, 0.1),
    },
  ]
}

/** What a loop of a goal is before it has read its start. */
export function fakeFreshGoalLoop(
  projectId: string,
  id: string,
  goal: Pick<GoalSummary, 'id' | 'version' | 'name'>,
  {
    now,
    budgetUsd,
    agents = [{ ...API_AGENT }],
  }: { now: number; budgetUsd: number; agents?: GoalAgentView[] },
): GoalLoopView {
  const place = goal.id === FAKE_GOAL_PLACE_ID
  return {
    id,
    projectId,
    goalId: goal.id,
    goalVersion: goal.version,
    name: goal.name,
    about: place ? 'Where does a new file belong?' : 'If I change this, what breaks?',
    measure: MEASURE,
    state: 'working',
    startedAt: now,
    agent: fakeGoalAgentModel(agents[0]!),
    agents,
    target: place ? 4 : TARGET,
    budgetUsd,
    spentUsd: 0,
    limits: [TEXT.signOffAfter(3, 8), TEXT.stopsAfter(3)],
    rounds: [],
  }
}

/** Why the sample loop does not go on: in the words of the tools. */
const CHECKOUT_BEHIND = TEXT.waitPartlyBroughtIn(
  'unable to unlink src/graph/affectedSubgraph.ts: Permission denied',
)
const MOVED = TEXT.waitNotConfirmed(TEXT.damage(2))
const MOVED_ROUNDS = TEXT.notConfirmed(TEXT.damage(2))

/** An agent whose plan is used up, and when it opens again. */
const awayUntilOpen = (now: number) =>
  ({
    failure: 'quota-exceeded',
    why: TEXT.planUsed,
    until: now + LIMIT_LEFT_MS,
    isTold: true,
  }) as const

/** The loop with its round at work handed on to the second agent, after the first used this much of it. */
function handedOn(loop: GoalLoopView, usd: number): GoalLoopView {
  const share = { agent: fakeGoalAgentModel(FOUR_AGENTS[0]!), costUsd: usd }
  return {
    ...loop,
    agents: loop.agents.map((agent, i) => {
      const moved = i === 0 ? usd : i === 1 ? -usd : 0
      return { ...agent, spentUsd: toCents(agent.spentUsd + moved) }
    }),
    rounds: loop.rounds.map((round) => (round.result ? round : { ...round, earlier: [share] })),
  }
}

/** The agents of a scene, with what holds one of them up and until when. */
function agentsOf(
  scene: FakeGoalLoopSceneId,
  now: number,
  rounds: readonly GoalRoundView[],
): GoalAgentView[] {
  const usdOf = (own: readonly GoalRoundView[]) =>
    toCents(own.reduce((sum, round) => sum + round.costUsd, 0))
  const spentUsd = usdOf(rounds)
  const shareOf = (at: number) => {
    const own = rounds.filter(({ n }) => (ROUNDS_OF_OTHERS[n] ?? 0) === at)
    const isHandedOn = rounds.some(({ earlier }) => earlier) && at < 2
    const handedOn = isHandedOn ? HANDED_ON.costUsd * (at === 0 ? 1 : -1) : 0
    return toCents(usdOf(own) + handedOn)
  }
  const planned = { failure: 'quota-exceeded', why: TEXT.planUsed } as const
  const opens = awayUntilOpen(now)
  switch (scene) {
    case 'agent-away':
      return [
        { ...CLI_AGENT, spentUsd: 0, away: opens },
        { ...API_AGENT, spentUsd },
      ]
    case 'agents':
    case 'handed-on':
    case 'agents-away': {
      const four = FOUR_AGENTS.map((agent, i) => ({ ...agent, spentUsd: shareOf(i) }))
      const [first, second, third] = four as [GoalAgentView, GoalAgentView, GoalAgentView]
      if (scene !== 'agents-away') return [{ ...first, away: opens }, ...four.slice(1)]
      const signedOut = { failure: 'auth-expired', why: TEXT.signInLost } as const
      return [
        { ...first, away: opens },
        { ...second, away: signedOut },
        { ...third, away: { ...planned, until: now + 2 * LIMIT_LEFT_MS } },
      ]
    }
    case 'limit':
      return [{ ...CLI_AGENT, spentUsd, away: opens }]
    case 'next-try':
      return [{ ...CLI_AGENT, spentUsd, away: { ...planned, until: now + NEXT_TRY_MS } }]
    case 'no-agent':
      return [{ ...CLI_AGENT, spentUsd, away: { failure: 'auth-expired', why: TEXT.signInLost } }]
    default:
      return [{ ...(BY_CLI.includes(scene) ? CLI_AGENT : API_AGENT), spentUsd }]
  }
}

/** The loop waiting for its agents, since its round stands still or since when it did already; the list it has `now` makes another wait of it then. */
export function fakeGoalLoopWaiting(loop: GoalLoopView, now: number): GoalLoopView {
  const gone = loop.agents.flatMap(({ name, away }) => (away ? [{ name, away }] : []))
  const whys = gone.map(({ name, away }) => TEXT.agentIs(name, away.why))
  const [first] = gone
    .flatMap(({ away: { why: _why, ...back } }) => (back.until === undefined ? [] : [back]))
    .sort((a, b) => (a.until ?? 0) - (b.until ?? 0))
  const paused = fakeGoalPausedRound(loop)
  const kept = paused ? ` ${TEXT.waitKept(paused.round.n, paused.step)}` : ''
  const text = `${first ? TEXT.noAgentYet(whys) : TEXT.noAgent(whys)}${kept}`
  const isSame = loop.waits?.forAgent === true
  const since = paused?.round.paused?.since ?? loop.rounds.at(-1)?.endedAt ?? loop.startedAt
  return {
    ...loop,
    state: 'needs',
    line: text,
    waits: {
      kind: 'host-fault',
      text,
      since: isSame ? loop.waits!.since : since,
      ...(isSame ? { changedAt: now } : {}),
      forAgent: true,
      ...(paused ? { round: paused.round.n } : {}),
      ...first,
    },
  }
}

function sceneLoop(scene: FakeGoalLoopSceneId, projectId: string, now: number): GoalLoopView {
  const goal = { id: FAKE_GOAL_ID, version: 1, name: NAME }
  const installing = (agoMs: number, isKnown: boolean) => {
    const at = { now: now - agoMs, budgetUsd: 500 }
    const fresh = fakeFreshGoalLoop(projectId, FAKE_GOAL_LOOP_ID, goal, at)
    return fakeGoalLoopInstalling(fresh, { startedAt: at.now, now, isKnown })
  }
  if (scene === 'installing' || scene === 'installing-again') {
    return installing(MIN, scene === 'installing-again')
  }
  if (scene === 'reading' || scene === 'reading-again') {
    return installing(READS_FOR_MS, scene === 'reading-again')
  }
  if (scene === 'agents-begun') {
    const startedAt = now - REVIEWS_FOR_MS
    const [first, ...others] = FOUR_AGENTS.slice(0, 3) as [GoalAgentView, ...GoalAgentView[]]
    const agents = [{ ...first, away: awayUntilOpen(now) }, ...others]
    const at = { now: startedAt - BEGUN.readForMs, budgetUsd: BEGUN.budgetUsd, agents }
    const fresh = fakeFreshGoalLoop(projectId, FAKE_GOAL_LOOP_ID, goal, at)
    const read = { ...fresh, start: START, now: START }
    return handedOn(fakeGoalLoopWithRound(read, 1, { startedAt, now }), GAVE_UP_USD)
  }
  const rounds = sampleRounds(scene, now)
  const spentUsd = Math.round(rounds.reduce((sum, round) => sum + round.costUsd, 0) * 100) / 100
  const last = rounds.filter((round) => round.result === 'kept').pop()!
  const startedAt = at(now, BEGAN_ON_DAY)
  const seen = rounds.filter((round) => round.endedAt! <= at(now, LOOKED_ON_DAY))
  const seenKept = seen.filter((round) => round.result === 'kept').pop()!
  const agents = agentsOf(scene, now, rounds)
  const base: GoalLoopView = {
    ...fakeFreshGoalLoop(projectId, FAKE_GOAL_LOOP_ID, goal, { now: startedAt, budgetUsd: 500 }),
    agents,
    agent: fakeGoalAgentModel(agents.find((agent) => !agent.away) ?? agents[0]!),
    start: START,
    now: last.after!,
    spentUsd,
    rounds,
    look: { at: at(now, LOOKED_ON_DAY), value: seenKept.after! },
  }
  const roundFor = (ms: number) => ({ startedAt: now - ms, now })
  const since = at(now, 10.5)
  /** Its next round, begun and then at a standstill since a moment ago. */
  const halted = (
    from: GoalLoopView,
    { batch = 3, forMs, agoMs }: { batch?: number; forMs: number; agoMs: number },
    pause: Pick<GoalRoundPause, 'cause' | 'why'>,
  ): GoalLoopView => {
    const pausedAt = now - agoMs
    const begun = { startedAt: pausedAt - forMs, now: pausedAt }
    return fakeGoalRoundPaused(fakeGoalLoopWithRound(from, batch, begun), {
      ...pause,
      since: pausedAt,
    })
  }
  const faulted = (why: string, forMs: number): GoalLoopView => {
    const loop = halted(base, { forMs, agoMs: now - since }, { cause: 'host-fault', why })
    const { round, step } = fakeGoalPausedRound(loop)!
    const text = `${TEXT.waitHostFault(why)} ${TEXT.waitKept(round.n, step)}`
    const waits = { kind: 'host-fault', text, since, round: round.n } as const
    return { ...loop, state: 'needs', line: text, waits }
  }
  /** The kept rounds measured together, begun this long ago. */
  const together = (agoMs: number): GoalLoopView => {
    const names = ['read-base', 'read-change', 'run-checks'] as const
    const steps = fakeGoalSteps(names, now - agoMs, 'reading')
    return fakeGoalLoopOnClock({ ...base, work: { at: 'confirm', since: now - agoMs, steps } }, now)
  }
  switch (scene) {
    case 'working':
    case 'none':
      return fakeGoalLoopWithRound(base, 3, roundFor(LIVE_FOR_MS))
    case 'repairing':
      return fakeGoalLoopWithRound(base, 3, { ...roundFor(LIVE_FOR_MS), repairs: 16 })
    case 'building':
    case 'agent-away':
    case 'agents':
      return fakeGoalLoopWithRound(base, 3, roundFor(BUILDS_FOR_MS))
    case 'handed-on': {
      const loop = fakeGoalLoopWithRound(base, 3, roundFor(BUILDS_FOR_MS + 9 * MIN))
      return { ...handedOn(loop, HANDED_ON_NOW_USD), estimatedUsd: HANDED_ON.estimatedUsd }
    }
    case 'machine': {
      const loop = fakeGoalLoopWithRound(base, 3, roundFor(CHECKS_FOR_MS))
      const { live, work } = loop
      return {
        ...loop,
        estimatedUsd: ESTIMATED_USD,
        rounds: loop.rounds.map((round) =>
          round.result ? round : { ...round, estimatedUsd: ESTIMATED_USD },
        ),
        live: { ...live!, estimatedUsd: ESTIMATED_USD },
        work: { ...work!, machine: { since: now - 3 * MIN, position: 2 } },
      }
    }
    case 'limit':
    case 'next-try':
    case 'agents-away':
    case 'no-agent': {
      const isNone = scene === 'no-agent'
      const why = TEXT.agentFailed(isNone ? TEXT.signInLost : TEXT.planUsed)
      const from = isNone ? fakeGoalBatchBroughtIn(base) : base
      const place = { ...CUT_OFF, batch: isNone ? 4 : 3 }
      return fakeGoalLoopWaiting(halted(from, place, { cause: 'agent', why }), now)
    }
    case 'confirm':
    case 'repaired':
      return together(CONFIRMS_FOR_MS)
    case 'bring-in':
      return { ...base, work: { at: 'bring-in', since: now - MIN / 2, steps: [] } }
    case 'between':
      return base
    case 'needs':
    case 'needs-pasted':
    case 'not-brought-in': {
      const askedAt = now - ASKED_FOR_MS
      const work = { at: 'confirm', steps: fakeGoalStepsMeasuredBy(askedAt) } as const
      const asked = atSignOff({ ...base, work }, askedAt)
      if (scene !== 'not-brought-in') return asked
      const text = TEXT.waitOverlap(['src/graph/affectedSubgraph.ts'])
      return { ...asked, line: text, waits: { ...asked.waits!, text } }
    }
    case 'needs-paused': {
      const askedAt = now - ASKED_FOR_MS
      const spent = { cause: 'spent', why: TEXT.spent } as const
      const agoMs = now - at(now, 10.345)
      const loop = halted(base, { forMs: SPENT_AT_BUILD_MS, agoMs }, spent)
      const work = { at: 'confirm', steps: fakeGoalStepsMeasuredBy(askedAt) } as const
      return atSignOff({ ...loop, budgetUsd: Math.floor(loop.spentUsd / 10) * 10, work }, askedAt)
    }
    case 'budget': {
      const spent = { cause: 'spent', why: TEXT.spent } as const
      const place = { batch: 4, forMs: SPENT_AT_REVIEW_MS, agoMs: now - since }
      const loop = halted(fakeGoalBatchBroughtIn(base), place, spent)
      const budgetUsd = Math.floor(loop.spentUsd / 10) * 10
      return fakeGoalLoopOutOfBudget({ ...loop, budgetUsd }, since)
    }
    case 'budget-between':
      return fakeGoalLoopOutOfBudget(
        { ...fakeGoalBatchBroughtIn(base), budgetUsd: spentUsd },
        since,
      )
    case 'reached':
      return { ...fakeGoalBatchBroughtIn(base), state: 'reached', line: TEXT.endedTarget }
    case 'ended':
      return { ...fakeGoalBatchBroughtIn(base), state: 'ended', line: TEXT.endedNoKeep(3) }
    case 'stopped':
      return fakeGoalLoopStopped(fakeGoalLoopWithRound(base, 3, roundFor(LIVE_FOR_MS)), now)
    case 'host-fault':
      return faulted(TEXT.dockerAway, LIVE_FOR_MS)
    case 'not-started':
      return faulted(TEXT.agentNotStarted, 0)
    case 'checkout-behind':
      return {
        ...fakeGoalBatchBroughtIn(base),
        state: 'needs',
        line: CHECKOUT_BEHIND,
        waits: { kind: 'host-fault', text: CHECKOUT_BEHIND, since },
      }
    case 'not-confirmed':
      return {
        ...fakeGoalBatchTakenOff(base, MOVED_ROUNDS),
        state: 'needs',
        line: MOVED,
        waits: { kind: 'not-confirmed', text: MOVED, since },
      }
  }
}

/** Whether a word names one of the scenes. */
export function isFakeGoalLoopScene(id: unknown): id is FakeGoalLoopSceneId {
  return (FAKE_GOAL_LOOP_SCENES as readonly unknown[]).includes(id)
}

/**
 * A goal loop in one of its states, as the one read of a project answers it:
 * the sample goal “If I change this, what breaks?”, every number, test and
 * commit of it made up, with its times counted back from `now`.
 */
export function fakeGoalLoopScene(
  scene: FakeGoalLoopSceneId,
  { now, projectId = FAKE_PROJECT_ID }: { now: number; projectId?: string },
): GoalLoopAnswer {
  if (scene === 'none') return { projectId, goals: fakeGoals(now) }
  const loop = withFakeGoalTallies(sceneLoop(scene, projectId, now), now)
  return { projectId, goals: fakeGoals(now, loop.start), loop }
}

/** The change between two commits of the sample loop, when both are its own. */
export function fakeGoalLoopDiffOf(
  loop: GoalLoopView | undefined,
  refs: { baseRef: string; headRef: string },
): GitDiffSummary | undefined {
  if (!loop) return undefined
  const pasted = loop.rounds.some((round) =>
    round.shownFirst.some((item) => item.kind === 'expected-value'),
  )
  const { signOff } = loop.waits ?? {}
  if (
    signOff?.confirmation.devSha === refs.baseRef &&
    signOff.confirmation.commit === refs.headRef
  ) {
    return fakeGoalLoopDiff(refs, signOff.rounds, pasted)
  }
  const round = loop.rounds.find((r) => r.commit === refs.headRef && r.from === refs.baseRef)
  return round && fakeGoalLoopDiff(refs, [round.n], pasted)
}

const ROUND_STEPS: ProcessRun['plan']['steps'] = [
  { id: 'build', name: 'Build', kind: 'agent', agentType: 'developer' },
  { id: 'checks', name: 'Checks', kind: 'check' },
  { id: 'review', name: 'Review', kind: 'judge' },
]

/** What the run of a round that stands still is read off, as `live` tells of one at work. */
function pausedLive(loop: GoalLoopView): GoalLoopView['live'] {
  const held = fakeGoalPausedRound(loop)
  if (!held) return undefined
  const { n, costUsd, runId, paused, startedAt } = held.round
  const since = paused?.since ?? startedAt
  return { round: n, step: held.step, detail: '', since, costUsd, runId }
}

/** The process run of the round at work, marked as a round of its loop, with the round's own time and cost. One that stands still is recorded as cancelled until it goes on. */
export function fakeGoalRoundRun(loop: GoalLoopView, now: number): ProcessRun | undefined {
  const live = loop.live ?? pausedLive(loop)
  if (!live) return undefined
  const isStill = !loop.live
  const startedAt = loop.rounds.find((round) => round.n === live.round)?.startedAt ?? live.since
  const workMs = Math.max(0, (isStill ? live.since : now) - startedAt)
  const at = ROUND_STEPS.findIndex((step) => step.name === live.step)
  const done = at < 0 ? ROUND_STEPS.length : at
  return {
    id: live.runId,
    projectId: loop.projectId,
    scope: { kind: 'project', projectId: loop.projectId },
    title: TEXT.roundTitle(loop.name, live.round),
    status: at < 0 ? 'succeeded' : isStill ? 'cancelled' : 'running',
    ...(isStill && at >= 0 ? { error: 'Cancelled.' } : {}),
    loopCounts: {},
    ...(at < 0 || isStill ? {} : { cursor: { stepId: ROUND_STEPS[at]!.id, iteration: 1 } }),
    ledger: ROUND_STEPS.slice(0, done + 1).map((step, i) => ({
      id: `${live.runId}-${step.id}`,
      stepId: step.id,
      iteration: 1,
      startedAt,
      ...(i < done
        ? { status: 'done', outcome: 'passed' }
        : isStill
          ? { status: 'done', outcome: 'unchecked', error: 'Cancelled.' }
          : { status: 'running' }),
    })),
    startedAt,
    updatedAt: live.since,
    totals: {
      costUsd: live.costUsd,
      workMs,
      time: {
        thinkingMs: workMs,
        toolMs: 0,
        systemMs: 0,
        otherMs: 0,
        runningMs: workMs,
        waitingMs: 0,
        tools: [],
      },
      ticking: false,
      at: now,
      steps: {},
    },
    goalRound: {
      goalId: loop.goalId,
      goalVersion: loop.goalVersion,
      goalHash: 'fake-goal-hash',
      loopId: loop.id,
      round: live.round,
    },
    plan: {
      definitionId: 'goal-round',
      definitionScope: 'global',
      definitionVersion: 1,
      name: 'Goal round: repair, check, review',
      steps: ROUND_STEPS,
      loops: [],
      frozenAt: startedAt,
    },
  }
}
