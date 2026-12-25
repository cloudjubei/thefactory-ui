import type {
  GoalLoopAnswer,
  GoalLoopSignOffView,
  GoalLoopView,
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
  FAKE_GOAL_ROUND_USD,
  FAKE_GOAL_TEST_FILE,
  FAKE_GOAL_TESTS,
} from './goalLoopConstants'
import { fakeGoalLoopDiff } from './goalLoopDiffs'
import { API_CONFIG } from './models'
import { FAKE_PROJECT_ID } from './projects'

export type FakeGoalLoopSceneId = (typeof FAKE_GOAL_LOOP_SCENES)[number]

const HOUR = 3_600_000
const DAY = 24 * HOUR

/** The sample loop's first day is day 0, and the scene is seen on day 10.58. */
const SEEN_ON_DAY = 10.58
const BEGAN_ON_DAY = 0.4
const LOOKED_ON_DAY = 9.67
const LIVE_FOR_MS = 37 * 60_000
/** The round at work got to its present step this long ago: the rest went into the steps before. */
const AT_STEP_FOR_MS = 9 * 60_000

const MEASURE = 'Counted tests failing'
const NAME = 'What breaks?'
const START = FAKE_GOAL_TESTS.length
const TARGET = 0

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

const WITHOUT_A_KEEP: readonly Sample[] = [
  dropped(10.4, 12, 'Follow callbacks stored on a class', TEXT.noGain, 1.1, 18.2),
  dropped(10.46, 11, 'Link getters to the fields they read', TEXT.gainTooSmall(1, 2), 1.2, 19.1),
  {
    ...dropped(10.52, 10, 'Guess links from file names', TEXT.damage(4), 1.1, 17.7),
    broken: 4,
  },
]

const NOT_STARTED: readonly Sample[] = [10.48, 10.5].map((day) => ({
  day,
  result: 'void',
  tried: '',
  why: TEXT.agentNotStarted,
  hours: 0.02,
  usd: 0,
  reached: 'Build',
  failed: true,
}))

const AFTER_THE_SAMPLES: Partial<Record<FakeGoalLoopSceneId, readonly Sample[]>> = {
  reached: TO_THE_TARGET,
  ended: WITHOUT_A_KEEP,
  'not-started': NOT_STARTED,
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

/** The scenes whose newest batch waits for its sign-off, or no longer holds: rounds 11 to 15. */
const WITH_OPEN_BATCH: readonly FakeGoalLoopSceneId[] = [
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

/** A loop with its round at work dropped by the person. */
export function fakeGoalLoopStopped(loop: GoalLoopView, now: number): GoalLoopView {
  const { live: _live, waits: _waits, ...rest } = loop
  return {
    ...rest,
    state: 'stopped',
    line: TEXT.endedStopped,
    rounds: loop.rounds.map((round) =>
      round.result
        ? round
        : {
            ...round,
            result: 'dropped',
            why: TEXT.stopped,
            endedAt: now,
            steps: endedSteps(round.steps.find((step) => step.state === 'now')?.name),
          },
    ),
  }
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
  const samples = [...SAMPLES, ...(AFTER_THE_SAMPLES[scene] ?? [])]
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
      broughtIn: sample.result === 'kept' && batchOf(scene, n) < batchOf(scene, samples.length),
      from: keptBefore(rounds, n),
      ...(sample.reached === 'Build' ? {} : { commit: fakeGoalCommit(n) }),
    })
    if (sample.result === 'kept' && after !== undefined) before = after
  }
  return rounds
}

/** A loop with its next round at work, in the batch given; it began with its step unless `startedAt` says earlier. */
export function fakeGoalLoopWithRound(
  loop: GoalLoopView,
  batch: number,
  {
    startedAt,
    ...live
  }: {
    step: GoalRoundStepName
    detail: string
    since: number
    costUsd: number
    startedAt?: number
  },
): GoalLoopView {
  const n = Math.max(0, ...loop.rounds.map((round) => round.n)) + 1
  const tried = NEXT_TRIED[(n - SAMPLES.length - 1 + NEXT_TRIED.length * 4) % NEXT_TRIED.length]!
  const runId = `fake-goal-round-${n}`
  const now = STEP_NAMES.indexOf(live.step)
  const { waits: _waits, line: _line, ...rest } = loop
  return {
    ...rest,
    state: 'working',
    spentUsd: loop.spentUsd + live.costUsd,
    rounds: [
      ...loop.rounds,
      {
        n,
        batch,
        runId,
        tried,
        why: '',
        startedAt: startedAt ?? live.since,
        costUsd: live.costUsd,
        before: loop.now ?? START,
        steps: STEP_NAMES.map((name, i) => ({
          name,
          state: i < now ? 'done' : i === now ? 'now' : 'off',
        })),
        repaired: [],
        lost: [],
        unstable: [],
        shownFirst: [],
        broughtIn: false,
        from: keptBefore(loop.rounds, n),
      },
    ],
    live: { round: n, ...live, tried, runId },
  }
}

function signOffOf(rounds: readonly GoalRoundView[], now: number): GoalLoopSignOffView {
  const batch = Math.max(...rounds.map((round) => round.batch))
  const own = rounds.filter((round) => round.batch === batch)
  const keptRounds = own.filter((round) => round.result === 'kept')
  const items = keptRounds.flatMap((round) => round.shownFirst)
  const isPasted = (item: GoalShownItem) =>
    item.kind === 'expected-value' || item.kind === 'fixture-name'
  return {
    batch,
    before: keptRounds[0]!.before,
    after: keptRounds[keptRounds.length - 1]!.after!,
    rounds: keptRounds.map((round) => round.n),
    dropped: own.filter((round) => round.result === 'dropped').map((round) => round.n),
    confirmation: {
      devSha: DEV_COMMIT,
      commit: CONFIRMED_COMMIT,
      checks: [
        { id: 'types', label: 'Type check', passed: true, summary: 'No errors.' },
        { id: 'unit', label: 'Unit tests', passed: true, summary: 'All passed.' },
      ],
      compared:
        '2 of 3 sample projects changed: the shop names 14 more callers, the mail service names 3 fewer.',
      at: at(now, 10.45),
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

/** What a loop of a goal is before its first round has ended. */
export function fakeFreshGoalLoop(
  projectId: string,
  id: string,
  goal: Pick<GoalSummary, 'id' | 'version' | 'name'>,
  { now, budgetUsd }: { now: number; budgetUsd: number },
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
    agent: { runner: 'api', model: API_CONFIG.model },
    start: START,
    now: START,
    target: place ? 4 : TARGET,
    budgetUsd,
    spentUsd: 0,
    limits: [TEXT.signOffAfter(3, 8), TEXT.stopsAfter(3), TEXT.roundAtMost(FAKE_GOAL_ROUND_USD)],
    rounds: [],
  }
}

/** Why the sample loop could not go on: in the words of the tools. */
const FAULT = TEXT.waitHostFault(TEXT.dockerAway)
const CHECKOUT_BEHIND = TEXT.waitPartlyBroughtIn(
  'unable to unlink src/graph/affectedSubgraph.ts: Permission denied',
)
const NOT_STARTED_FAULT = TEXT.waitHostFault(TEXT.agentNotStarted)
const MOVED = TEXT.waitNotConfirmed(TEXT.damage(2))
const MOVED_ROUNDS = TEXT.notConfirmed(TEXT.damage(2))

function sceneLoop(scene: FakeGoalLoopSceneId, projectId: string, now: number): GoalLoopView {
  const rounds = sampleRounds(scene, now)
  const spentUsd = Math.round(rounds.reduce((sum, round) => sum + round.costUsd, 0) * 100) / 100
  const last = rounds.filter((round) => round.result === 'kept').pop()!
  const startedAt = at(now, BEGAN_ON_DAY)
  const seen = rounds.filter((round) => round.endedAt! <= at(now, LOOKED_ON_DAY))
  const seenKept = seen.filter((round) => round.result === 'kept').pop()!
  const base: GoalLoopView = {
    ...fakeFreshGoalLoop(
      projectId,
      FAKE_GOAL_LOOP_ID,
      { id: FAKE_GOAL_ID, version: 1, name: NAME },
      { now: startedAt, budgetUsd: 500 },
    ),
    now: last.after!,
    spentUsd,
    rounds,
    look: { at: at(now, LOOKED_ON_DAY), value: seenKept.after! },
  }
  const measuring = {
    step: 'Measure',
    detail: TEXT.allTests,
    startedAt: now - LIVE_FOR_MS,
    since: now - AT_STEP_FOR_MS,
    costUsd: 9.5,
  } as const
  const since = at(now, 10.5)
  switch (scene) {
    case 'working':
    case 'none':
      return fakeGoalLoopWithRound(base, 3, measuring)
    case 'between':
      return base
    case 'needs':
    case 'needs-pasted':
    case 'not-brought-in': {
      const signOff = signOffOf(rounds, now)
      const text =
        scene === 'not-brought-in'
          ? TEXT.waitOverlap(['src/graph/affectedSubgraph.ts'])
          : TEXT.waitSignOff(signOff.batch)
      return {
        ...base,
        state: 'needs',
        line: text,
        waits: { kind: 'sign-off', text, since, signOff },
      }
    }
    case 'budget':
      return {
        ...fakeGoalBatchBroughtIn(base),
        state: 'budget',
        budgetUsd: Math.ceil(spentUsd / 10) * 10,
        line: TEXT.waitBudget,
        waits: { kind: 'budget', text: TEXT.waitBudget, since },
      }
    case 'reached':
      return { ...fakeGoalBatchBroughtIn(base), state: 'reached', line: TEXT.endedTarget }
    case 'ended':
      return { ...fakeGoalBatchBroughtIn(base), state: 'ended', line: TEXT.endedNoKeep(3) }
    case 'stopped':
      return fakeGoalLoopStopped(fakeGoalLoopWithRound(base, 3, measuring), now)
    case 'host-fault': {
      const { live: _live, ...loop } = fakeGoalLoopWithRound(base, 3, {
        ...measuring,
        startedAt: at(now, 10.4),
        since: at(now, 10.45),
      })
      return {
        ...loop,
        state: 'needs',
        line: FAULT,
        waits: { kind: 'host-fault', text: FAULT, since },
      }
    }
    case 'not-started':
      return {
        ...base,
        state: 'needs',
        line: NOT_STARTED_FAULT,
        waits: { kind: 'host-fault', text: NOT_STARTED_FAULT, since },
      }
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
  return { projectId, goals: fakeGoals(now, START), loop: sceneLoop(scene, projectId, now) }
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

/** The process run of the round at work, marked as a round of its loop, with the round's own time and cost. */
export function fakeGoalRoundRun(loop: GoalLoopView, now: number): ProcessRun | undefined {
  const { live } = loop
  if (!live) return undefined
  const startedAt = loop.rounds.find((round) => round.n === live.round)?.startedAt ?? live.since
  const workMs = Math.max(0, now - startedAt)
  const at = ROUND_STEPS.findIndex((step) => step.name === live.step)
  const done = at < 0 ? ROUND_STEPS.length : at
  return {
    id: live.runId,
    projectId: loop.projectId,
    scope: { kind: 'project', projectId: loop.projectId },
    title: TEXT.roundTitle(loop.name, live.round),
    status: at < 0 ? 'succeeded' : 'running',
    loopCounts: {},
    ...(at < 0 ? {} : { cursor: { stepId: ROUND_STEPS[at]!.id, iteration: 1 } }),
    ledger: ROUND_STEPS.slice(0, done + 1).map((step, i) => ({
      id: `${live.runId}-${step.id}`,
      stepId: step.id,
      iteration: 1,
      startedAt,
      ...(i < done ? { status: 'done', outcome: 'passed' } : { status: 'running' }),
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
