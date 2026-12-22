import type { Feature, StoryPlanQuestion, StoryPlanReading } from 'thefactory-tools/types'

const T = '2026-12-08T09:00:00.000Z'

type Seed = [id: string, title: string, status: Feature['status'], description: string]

const BASE: Seed[] = [
  ['docs', 'Project documentation: FILE_ORGANISATION.md', 'done', 'Keep the file map current.'],
  [
    'calls',
    'Make agent function calling more error-safe',
    'done',
    'Tool calls survive bad arguments.',
  ],
  ['tests', 'Unit tests failing', 'pending', 'Fix the tests that fail on main.'],
  [
    'pricing',
    'Integrate current pricing for an agentRun',
    'pending',
    'Price each run with today’s rates.',
  ],
  ['watcher', 'FilesWatcherWithIndex needs to be reworked', 'pending', 'One watcher, one index.'],
  ['standard', 'Code standard', 'done', 'Lint and format on every change.'],
]

const FILLER = [
  'Storing runs goes through HistoryStore',
  'ProjectTools with subscribers',
  'StoryTools with subscribers',
  'Finish spec',
  'Compilation and linting tools',
  'Enhanced searchFiles tool',
  'Advanced file reading tools',
  'Non-LLM history summarization',
  'Enforcing structured output',
  'GitTools monitor lifecycle',
]

const NEW: Seed[] = [
  [
    'retry',
    'Retry a flaky check once',
    'pending',
    'A check marked flaky gets one retry before it fails the run.',
  ],
  [
    'durations',
    'Report each check’s duration',
    'pending',
    'The run report lists how long each check took.',
  ],
]

const feature = ([id, title, status, description]: Seed): Feature => ({
  id,
  title,
  status,
  description,
  context: [],
  createdAt: T,
  updatedAt: T,
})

/** The story's own features: six, or 64 for the big story. */
export function planReviewFeatures(big: boolean): Feature[] {
  const filler = big
    ? Array.from(
        { length: 58 },
        (_, i): Seed => [
          `more-${i + 1}`,
          FILLER[i % FILLER.length]!,
          i % 3 === 0 ? 'done' : 'pending',
          '',
        ],
      )
    : []
  return [...BASE, ...filler].map(feature)
}

const QUESTIONS: StoryPlanQuestion[] = [
  {
    id: 'q-retry',
    question: 'Which checks get the retry?',
    answers: ['Only checks marked flaky', 'Every check'],
    effects: [
      'A check you mark flaky gets one more try; any other failure still fails the run.',
      'Any failing check gets one more try. Runs take longer, and a real failure can slip past once.',
    ],
    featureId: 'retry',
  },
  {
    id: 'q-watcher',
    question: 'Drop the watcher rework, since the retry covers its symptom?',
    answers: ['Drop it', 'Keep it'],
    effects: [
      'The feature leaves the story; the retry handles the flaky watcher test.',
      'The rework stays as its own feature, after the retry.',
    ],
    featureId: 'watcher',
  },
]

const STORY_QUESTION: StoryPlanQuestion = {
  id: 'q-ship',
  question: 'Ship the retry before the speed work?',
  answers: ['Yes, retry first', 'Together'],
  effects: ['The retry ships this week; speed work follows.', 'One release with both.'],
}

/** How the questions stand in a state: unanswered, all answered, or one in the person's own words. */
export type PlanReviewAnswers = 'open' | 'answered' | 'own'

/**
 * What the plan shows already built: nothing, the planner's one flag, or the
 * manager's check finding two features with their evidence — both set to
 * drop, or the second kept.
 */
export type PlanReviewBuilt = boolean | 'check' | 'check-kept'

const PRICING_LINKS = [
  {
    kind: 'commit' as const,
    ref: '4f2a1c0e9d8b7a6f5e4d3c2b1a0f9e8d7c6b5a49',
    label: 'dev @ 4f2a1c0',
    lines: ['Price each agent run from the current table', '2026-12-05'],
  },
  {
    kind: 'file' as const,
    ref: 'src/llmCosts/runPricing.ts:12',
    label: 'src/llmCosts/runPricing.ts',
    lines: [
      '12  export function priceAgentRun(run, table)',
      'Found by code search for “priceAgentRun”',
    ],
  },
  {
    kind: 'file' as const,
    ref: 'src/llmCosts/runPricing.test.ts:8',
    label: 'runPricing.test.ts',
    lines: [
      '8  describe(“priceAgentRun”, …) — 12 tests',
      'Found by code search for “priceAgentRun”',
    ],
  },
]

const DURATION_LINKS = [
  {
    kind: 'commit' as const,
    ref: '7b81d02a1b2c3d4e5f60718293a4b5c6d7e8f901',
    label: 'dev @ 7b81d02',
    lines: ['Run report lists each check’s duration', '2026-12-03'],
  },
  {
    kind: 'file' as const,
    ref: 'src/report/checkDurations.ts:21',
    label: 'src/report/checkDurations.ts',
    lines: [
      '21  export function checkDurationRows(checks)',
      'Found by code search for “checkDurationRows”',
    ],
  },
]

function builtOf(built: PlanReviewBuilt) {
  if (built === true) {
    return [
      {
        featureId: 'pricing',
        evidence:
          'On dev since 4f2a1c0: src/llmCosts/runPricing.ts prices each agent run from the current table.',
        at: T,
      },
    ]
  }
  if (!built) return undefined
  return [
    {
      featureId: 'pricing',
      evidence: 'On dev since 4f2a1c0: Price each agent run from the current table',
      at: T,
      by: 'manager' as const,
      links: PRICING_LINKS,
    },
    {
      featureId: 'durations',
      evidence: 'On dev since 7b81d02: Run report lists each check’s duration',
      at: T,
      by: 'manager' as const,
      links: DURATION_LINKS,
      ...(built === 'check-kept' ? { keep: true as const } : {}),
    },
  ]
}

/** The plan waiting at its gate for the story, big or small, its questions as the state has them. */
export function planReviewReading(
  big: boolean,
  answers: PlanReviewAnswers = 'open',
  built: PlanReviewBuilt = false,
): StoryPlanReading {
  const found = builtOf(built)
  const features = planReviewFeatures(big)
  const questions = [...QUESTIONS, ...(big ? [] : [STORY_QUESTION])].map((q) =>
    answers === 'answered'
      ? { ...q, answer: q.answers[q.id === 'q-watcher' ? 1 : 0]! }
      : answers === 'own' && q.id === 'q-retry'
        ? { ...q, answer: 'Only checks on main' }
        : q,
  )
  return {
    draft: {
      storyId: 'story-ongoing',
      runId: 'plan-run',
      story: {
        plan: 'Keep the tools checks green: fix the failing tests first, retry only flaky checks, then speed things up.',
      },
      features: [],
      questions,
      changeRequests: [],
      ...(found ? { built: found } : {}),
      createdAt: T,
      updatedAt: T,
    },
    view: {
      storyId: 'story-ongoing',
      runId: 'plan-run',
      spec: [
        {
          field: 'plan',
          after:
            'Keep the tools checks green: fix the failing tests first, retry only flaky checks, then speed things up.',
        },
      ],
      features: [
        ...features.map((f) => ({
          id: f.id,
          title: f.title,
          mark:
            f.id === 'tests'
              ? ('changed' as const)
              : f.id === 'watcher'
                ? ('dropped' as const)
                : ('unchanged' as const),
          changed: f.id === 'tests' ? (['acceptance', 'plan'] as const).slice() : [],
        })),
        ...NEW.map(([id, title]) => ({ id, title, mark: 'new' as const, changed: [] })),
      ],
      questions,
      changeRequests: [],
      notReady: [],
      ...(found ? { built: found } : {}),
      ...(built === 'check' || built === 'check-kept'
        ? {
            builtChecked: {
              ref: 'dev',
              sha: '9c1e2a4b5d6e7f8091a2b3c4d5e6f708192a3b4c',
              at: Date.parse(T),
            },
          }
        : {}),
    },
    planned: {
      id: 'story-ongoing',
      title: 'Ongoing improvements',
      description: '',
      status: 'pending',
      features: [...features.filter((f) => f.id !== 'watcher'), ...NEW.map(feature)],
      createdAt: T,
      updatedAt: T,
    },
    featureChanges: [
      {
        featureId: 'tests',
        title: 'Unit tests failing',
        mark: 'changed',
        fields: [
          { field: 'acceptance', after: 'main’s unit suite passes twice in a row.' },
          { field: 'plan', after: 'Group the failures by cause and fix the shared ones first.' },
        ],
      },
      ...NEW.map(([id, title, , description]) => ({
        featureId: id,
        title,
        mark: 'new' as const,
        fields: [
          { field: 'title' as const, after: title },
          { field: 'description' as const, after: description },
        ],
      })),
    ],
  }
}
