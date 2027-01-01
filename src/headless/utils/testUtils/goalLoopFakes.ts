import type {
  GoalAgentTally,
  GoalAgentView,
  GoalLoopAnswer,
  GoalLoopView,
  GoalRoundStepName,
  GoalRoundView,
} from 'thefactory-tools/types'

const HOUR = 3_600_000

/** Ten in the morning in the reader's own time zone, so that a printed time reads the same everywhere. */
export const GOAL_T0 = new Date(2026, 11, 14, 10, 0).getTime()

export const goalAt = (hours: number): number => GOAL_T0 + hours * HOUR

const DONE = [
  { name: 'Build', state: 'done' },
  { name: 'Checks', state: 'done' },
  { name: 'Review', state: 'done' },
  { name: 'Measure', state: 'done' },
  { name: 'Verdict', state: 'done' },
] satisfies GoalRoundView['steps']

export const goalRound = (n: number, over: Partial<GoalRoundView> = {}): GoalRoundView => ({
  n,
  batch: 1,
  runId: `run-${n}`,
  agent: { runner: 'cli', cli: 'codex', model: 'gpt-5' },
  result: 'dropped',
  tried: `Try ${n}`,
  why: 'no gain',
  startedAt: goalAt(n * 10 - 1),
  endedAt: goalAt(n * 10),
  costUsd: 10,
  before: 20,
  after: 20,
  steps: DONE,
  repaired: [],
  lost: [],
  unstable: [],
  shownFirst: [],
  review: { approved: true, text: 'General.' },
  broughtIn: false,
  from: 'a0',
  commit: `c${n}`,
  ...over,
})

/** Kept from 20 to 17 and signed off, dropped, kept to 15 in a new batch, then void: three days of work. */
export const GOAL_ROUNDS: readonly GoalRoundView[] = [
  goalRound(1, {
    result: 'kept',
    after: 17,
    why: '3 fewer failing',
    repaired: ['test/a.test.ts › names a caller', 'b', 'c'],
    broughtIn: true,
  }),
  goalRound(2, { before: 17, after: 17, from: 'c1' }),
  goalRound(3, {
    batch: 2,
    result: 'kept',
    before: 17,
    after: 15,
    why: '2 fewer failing',
    from: 'c1',
    shownFirst: [
      { kind: 'documentation', path: 'docs/a.md', text: 'Documentation changed: docs/a.md' },
    ],
  }),
  goalRound(4, {
    batch: 2,
    result: 'void',
    before: 15,
    after: undefined,
    why: 'the test report was missing',
    from: 'c3',
    steps: DONE.map((step, i) => (i < 3 ? step : { ...step, state: i === 3 ? 'bad' : 'off' })),
  }),
]

export const GOAL_NOW = goalAt(60)

export const GOAL_AGENT: GoalAgentView = {
  runner: 'cli',
  cli: 'codex',
  model: 'gpt-5',
  turnLimit: { limitTurns: true, maxTurns: 50 },
  name: 'Codex · gpt-5',
  spentUsd: 44,
}

/** An agent of a list on the API, or on a CLI with a login of its own. */
export const goalAgent = (over: Partial<GoalAgentView> = {}): GoalAgentView => ({
  ...GOAL_AGENT,
  authCredentialId: 'login-1',
  spentUsd: 0,
  ...over,
})

/** What an agent did: two attempts of round 1, over, on a plan; most of the time in its tools. */
export const goalTally = (over: Partial<GoalAgentTally> = {}): GoalAgentTally => ({
  includedTokens: 30_000,
  listCostUsd: 0.15,
  byModel: [
    {
      provider: 'openai',
      model: 'gpt-5',
      billing: 'subscription',
      inputTokens: 10_000,
      outputTokens: 2_000,
      cacheReadTokens: 18_000,
      cacheWriteTokens: 0,
      listCostUsd: 0.15,
    },
  ],
  rounds: [1],
  attempts: 2,
  workMs: 192_000,
  time: {
    thinkingMs: 57_000,
    toolMs: 120_000,
    systemMs: 5_000,
    otherMs: 10_000,
    runningMs: 0,
    waitingMs: 0,
    tools: [{ name: 'Bash', calls: 31, ms: 120_000 }],
  },
  ticking: false,
  at: GOAL_NOW,
  usedUsd: 0.15,
  ...over,
})

export const GOAL_API_AGENT: GoalAgentView = {
  runner: 'api',
  llmConfigId: 'config-1',
  provider: 'anthropic',
  model: 'claude-opus-5-5',
  turnLimit: GOAL_AGENT.turnLimit,
  name: 'API · claude-opus-5-5',
  spentUsd: 0,
}

export const goalLoop = (over: Partial<GoalLoopView> = {}): GoalLoopView => ({
  id: 'loop-1',
  projectId: 'shop',
  goalId: 'goal-1',
  goalVersion: 1,
  name: 'What breaks?',
  about: 'If I change this, what breaks?',
  measure: 'Counted tests failing',
  state: 'working',
  startedAt: GOAL_T0,
  agent: { runner: 'cli', cli: 'codex', model: 'gpt-5' },
  agents: [GOAL_AGENT],
  start: 20,
  now: 15,
  target: 5,
  budgetUsd: 200,
  spentUsd: 44,
  limits: ['Stops after 3 rounds without a keep'],
  rounds: [...GOAL_ROUNDS],
  look: { at: goalAt(25), value: 17 },
  ...over,
})

export const GOAL_LIVE = {
  round: 5,
  step: 'Build',
  detail: 'attempt 1',
  since: goalAt(59.8),
  costUsd: 4,
  tried: 'Try 5',
  runId: 'run-5',
} satisfies GoalLoopView['live']

/** The loop with round 5 at work: an hour in, and twelve minutes on its present step. */
export const goalLoopAtWork = (over: Partial<GoalLoopView> = {}): GoalLoopView =>
  goalLoop({
    rounds: [
      ...GOAL_ROUNDS,
      goalRound(5, {
        batch: 2,
        result: undefined,
        after: undefined,
        endedAt: undefined,
        why: '',
        before: 15,
        startedAt: goalAt(59),
        costUsd: 4,
      }),
    ],
    live: GOAL_LIVE,
    ...over,
  })

/** The loop with round 5 standing still at a step, its work kept: at its review for want of budget. */
export const goalLoopPaused = (
  over: Partial<GoalLoopView> = {},
  { step = 'Review', ...round }: Partial<GoalRoundView> & { step?: GoalRoundStepName } = {},
): GoalLoopView => {
  const at = DONE.findIndex(({ name }) => name === step)
  return goalLoop({
    state: 'budget',
    spentUsd: 200,
    rounds: [
      ...GOAL_ROUNDS,
      goalRound(5, {
        batch: 3,
        result: undefined,
        after: undefined,
        endedAt: undefined,
        review: undefined,
        why: '',
        before: 15,
        startedAt: goalAt(57),
        costUsd: 14,
        from: 'c3',
        paused: { cause: 'spent', why: 'the money it may use is used up', since: goalAt(59) },
        steps: DONE.map(({ name }, i) => ({
          name,
          state: i < at ? 'done' : i === at ? 'paused' : 'off',
        })),
        ...round,
      }),
    ],
    waits: {
      kind: 'budget',
      text: `The budget is used up. Round 5 is kept at ${step}, and goes on from there once you add to it.`,
      since: goalAt(59),
      round: 5,
    },
    ...over,
  })
}

/** The loop waiting for a sign-off of round 3. */
export const goalLoopAtSignOff = (over: Partial<GoalLoopView> = {}): GoalLoopView =>
  goalLoop({
    state: 'needs',
    waits: {
      kind: 'sign-off',
      text: 'Batch 2 is measured and waits for your sign-off.',
      since: goalAt(55),
      signOff: {
        batch: 2,
        before: 17,
        after: 15,
        rounds: [3],
        dropped: [],
        confirmation: {
          devSha: 'dev1',
          commit: 'whole1',
          checks: [{ id: 'types', label: 'Type check', passed: true, summary: '' }],
          compared: 'One map changed.',
          at: goalAt(54),
        },
        unstable: [],
        shownFirst: [
          { kind: 'documentation', path: 'docs/a.md', text: 'Documentation changed: docs/a.md' },
        ],
        ignored: ['test/slow.test.ts › is fast'],
        limits: ['Not proof on unseen code.'],
      },
    },
    ...over,
  })

export const goalAnswer = (loop?: GoalLoopView): GoalLoopAnswer => ({
  projectId: 'shop',
  goals: [
    {
      id: 'goal-1',
      version: 1,
      name: 'What breaks?',
      line: 'Counted tests failing: 20 → 5',
      approvedAt: GOAL_T0,
    },
    {
      id: 'goal-2',
      version: 1,
      name: 'Where does it go?',
      line: 'Counted tests failing: down to 0',
      approvedAt: GOAL_T0,
    },
  ],
  ...(loop ? { loop } : {}),
})
