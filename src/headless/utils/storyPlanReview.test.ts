import { describe, expect, it } from 'vitest'
import type { Story, StoryPlanReading } from 'thefactory-tools/types'

import {
  storyPlanFeatureTarget,
  storyPlanQuestionTarget,
  storyPlanReviewButtons,
  storyPlanReviewListEmpty,
  storyPlanReviewShows,
  storyPlanReviewStage,
  storyPlanReviewView,
  storyPlanTargetFeature,
} from './storyPlanReview'
import { storyPlanDecisions } from './storyPlanGate'
import { STORY_PLAN_OVERVIEW_TARGET, STORY_PLAN_REVIEW_COPY } from './storyPlanReviewConstants'

const T = '2026-12-01T00:00:00.000Z'

const planned = (features: { id: string; description?: string }[]): Story => ({
  id: 's1',
  title: 'Ongoing improvements',
  description: 'Keep the checks green',
  status: 'pending',
  features: features.map((f) => ({
    id: f.id,
    title: f.id,
    status: 'pending' as const,
    description: f.description ?? '',
    context: [],
    createdAt: T,
    updatedAt: T,
  })),
  createdAt: T,
  updatedAt: T,
})

const reading = (
  view: Partial<StoryPlanReading['view']> = {},
  over: Partial<Omit<StoryPlanReading, 'view'>> = {},
): StoryPlanReading => ({
  draft: {
    storyId: 's1',
    runId: 'plan',
    story: {},
    features: [],
    questions: [],
    changeRequests: [],
    createdAt: T,
    updatedAt: T,
  },
  view: {
    storyId: 's1',
    runId: 'plan',
    spec: [],
    features: [],
    questions: [],
    changeRequests: [],
    notReady: [],
    ...view,
  },
  planned: planned([]),
  featureChanges: [],
  ...over,
})

const BIG = reading(
  {
    spec: [{ field: 'plan', after: 'Fix the failing tests first.' }],
    features: [
      { id: 'docs', title: 'Docs', mark: 'unchanged', changed: [] },
      {
        id: 'tests',
        title: 'Unit tests failing',
        mark: 'changed',
        changed: ['acceptance', 'plan'],
      },
      { id: 'watcher', title: 'Watcher rework', mark: 'dropped', changed: [] },
      { id: 'lint', title: 'Code standard', mark: 'unchanged', changed: [] },
      { id: 'retry', title: 'Retry a flaky check once', mark: 'new', changed: [] },
      { id: 'times', title: 'Report check times', mark: 'new', changed: [] },
    ],
    questions: [
      {
        id: 'q1',
        question: 'Which checks get the retry?',
        answers: ['Only flaky ones', 'Every check'],
        effects: ['A flaky check gets one more try.', 'Runs take longer.'],
        featureId: 'retry',
      },
      {
        id: 'q2',
        question: 'Drop the rework?',
        answers: ['Drop it', 'Keep it'],
        featureId: 'watcher',
        answer: 'Keep it',
      },
      {
        id: 'q3',
        question: 'Ship this week?',
        answers: ['Yes', 'No'],
        answer: 'Next week instead',
      },
    ],
  },
  {
    planned: planned([
      { id: 'docs' },
      { id: 'tests' },
      { id: 'lint' },
      { id: 'retry', description: 'One retry before it fails.' },
      { id: 'times' },
    ]),
    featureChanges: [
      {
        featureId: 'tests',
        title: 'Unit tests failing',
        mark: 'changed',
        fields: [
          { field: 'acceptance', after: 'Main passes twice.' },
          { field: 'plan', before: '1. Look', after: '1. Group failures' },
        ],
      },
      { featureId: 'retry', title: 'Retry a flaky check once', mark: 'new', fields: [] },
    ],
  },
)

describe('storyPlanReviewView — the strip', () => {
  it('counts what the plan adds, changes and drops, the story’s fields, then what it keeps', () => {
    const view = storyPlanReviewView(BIG)
    expect(view.counts).toEqual([
      { key: 'new', label: '2 new features', tone: 'review', target: 'feature:retry' },
      { key: 'changed', label: '1 changed', tone: 'on_hold', target: 'feature:tests' },
      { key: 'dropped', label: '1 dropped', tone: 'stuck', target: 'feature:watcher' },
      {
        key: 'spec',
        label: 'Story plan written',
        tone: 'review',
        target: STORY_PLAN_OVERVIEW_TARGET,
      },
      { key: 'unchanged', label: '2 unchanged', tone: 'muted' },
    ])
    expect(view.unchanged).toBe(2)
    expect(view.hidden).toBe(2)
  })

  it('counts every unchanged feature on the strip but hides only those no question is about', () => {
    const view = storyPlanReviewView(
      reading({
        features: [
          { id: 'asked', title: 'Asked', mark: 'unchanged', changed: [] },
          { id: 'quiet', title: 'Quiet', mark: 'unchanged', changed: [] },
          { id: 'tests', title: 'Tests', mark: 'changed', changed: ['plan'] },
        ],
        questions: [{ id: 'q', question: 'Q?', answers: ['A'], featureId: 'asked' }],
      }),
    )
    expect(view.counts.find((c) => c.key === 'unchanged')?.label).toBe('2 unchanged')
    expect(view.unchanged).toBe(2)
    expect(view.hidden).toBe(1)
  })

  it('hides nothing when a question is about every unchanged feature', () => {
    const view = storyPlanReviewView(
      reading({
        features: [{ id: 'asked', title: 'Asked', mark: 'unchanged', changed: [] }],
        questions: [{ id: 'q', question: 'Q?', answers: ['A'], featureId: 'asked' }],
      }),
    )
    expect(view.unchanged).toBe(1)
    expect(view.hidden).toBe(0)
  })

  it('leaves out what the plan does not do, and says one new feature in the singular', () => {
    const view = storyPlanReviewView(
      reading({ features: [{ id: 'n', title: 'N', mark: 'new', changed: [] }] }),
    )
    expect(view.counts).toEqual([
      { key: 'new', label: '1 new feature', tone: 'review', target: 'feature:n' },
    ])
    expect(view).not.toHaveProperty('overview')
  })

  it('names every story field the plan changes, and says changed when one had a value', () => {
    const view = storyPlanReviewView(
      reading({
        spec: [
          { field: 'description', before: 'Old spec', after: 'New spec' },
          { field: 'plan', after: 'A plan' },
          { field: 'proofPlan', before: [], after: { kinds: ['unit-tests'] } },
        ],
      }),
    )
    expect(view.counts[0]?.label).toBe('Story spec, plan and proof plan changed')
    expect(view.overview?.markLabel).toBe('Spec, plan and proof plan changed')
    expect(view.overview?.spec.map((s) => [s.label, s.before, s.after])).toEqual([
      ['Spec', 'Old spec', 'New spec'],
      ['Plan', '—', 'A plan'],
      ['Proof plan', '—', 'unit-tests'],
    ])
  })

  it('says how many questions are left of all, and jumps to the first left', () => {
    const view = storyPlanReviewView(BIG)
    expect(view.questionsLine).toBe('1 of 3 questions to answer')
    expect(view.questionTarget).toBe(storyPlanQuestionTarget('q1'))
  })

  it('says the questions are answered once none is left, and jumps to the first', () => {
    const one = reading({ questions: [{ id: 'q', question: 'Q?', answers: ['A'], answer: 'A' }] })
    const view = storyPlanReviewView(one)
    expect(view.questionsLine).toBe(STORY_PLAN_REVIEW_COPY.questionsAnswered)
    expect(view.questionTarget).toBe('question:q')
    const open = storyPlanReviewView(
      reading({ questions: [{ id: 'q', question: 'Q?', answers: ['A'] }] }),
    )
    expect(open.questionsLine).toBe('1 of 1 question to answer')
  })

  it('has no questions line with no questions', () => {
    const view = storyPlanReviewView(reading())
    expect(view).not.toHaveProperty('questionsLine')
    expect(view).not.toHaveProperty('questionTarget')
  })
})

describe('storyPlanReviewView — work already built', () => {
  it('counts what the planner found already built first, jumping to it, and lists where it is', () => {
    const view = storyPlanReviewView(
      reading({
        features: [{ id: 'f1', title: 'Images', mark: 'unchanged', changed: [] }],
        built: [
          { featureId: 'f1', evidence: 'On dev in 4f2a.', at: T },
          { evidence: 'All of it.', at: T },
        ],
      }),
    )
    expect(view.counts[0]).toEqual({
      key: 'built',
      label: '2 already built',
      tone: 'on_hold',
      target: 'feature:f1',
    })
    expect(view.built.map((b) => [b.featureId, b.about, b.evidence])).toEqual([
      ['f1', 'Images', 'On dev in 4f2a.'],
      [undefined, 'The story', 'All of it.'],
    ])
  })

  it('marks a feature found built — dropped while it is set to drop, not once kept — and says where the check looked', () => {
    const view = storyPlanReviewView(
      reading({
        features: [
          { id: 'f1', title: 'Images', mark: 'unchanged', changed: [] },
          { id: 'f2', title: 'Video', mark: 'unchanged', changed: [] },
          { id: 'f3', title: 'Audio', mark: 'unchanged', changed: [] },
        ],
        built: [
          { featureId: 'f1', evidence: 'On dev.', at: T, by: 'manager' },
          { featureId: 'f2', evidence: 'On dev.', at: T, by: 'manager', keep: true },
        ],
        builtChecked: { ref: 'dev', sha: '9c1e2a4b5d', at: 1 },
      }),
    )
    expect(view.features.f1).toMatchObject({ built: { dropping: true } })
    expect(view.features.f2).toMatchObject({ built: { dropping: false } })
    expect(view.features.f3).toBeUndefined()
    expect(view.builtChecked).toBe('Checked against dev @ 9c1e2a4 by commit words and code search')
    expect(storyPlanReviewView(reading()).builtChecked).toBeUndefined()
  })

  it('jumps to the overview when only the story is flagged, and counts nothing without flags', () => {
    expect(
      storyPlanReviewView(reading({ built: [{ evidence: 'All of it.', at: T }] })).counts[0],
    ).toMatchObject({ key: 'built', label: '1 already built', target: STORY_PLAN_OVERVIEW_TARGET })
    expect(storyPlanReviewView(reading()).counts.some((c) => c.key === 'built')).toBe(false)
  })
})

describe('storyPlanReviewView — the features', () => {
  it('marks each feature of the story the plan changes or drops, with what a change writes', () => {
    const { features } = storyPlanReviewView(BIG)
    expect(Object.keys(features)).toEqual(['tests', 'watcher'])
    expect(features.tests).toMatchObject({
      mark: 'changed',
      markLabel: 'Changed',
      tone: 'on_hold',
      changeLine: 'Acceptance written · Plan changed',
    })
    expect(features.tests?.changes?.fields.map((f) => f.label)).toEqual(['Acceptance', 'Plan'])
    expect(features.watcher).toMatchObject({ markLabel: 'Dropped', tone: 'stuck', changeLine: '' })
    expect(features.watcher).not.toHaveProperty('changes')
  })

  it('names a changed field as written when the drafted changes were not read', () => {
    const view = storyPlanReviewView(
      reading({ features: [{ id: 'f', title: 'F', mark: 'changed', changed: ['context'] }] }),
    )
    expect(view.features.f?.changeLine).toBe('Context files written')
  })

  it('keeps an unchanged feature a question is about, unmarked', () => {
    const view = storyPlanReviewView(
      reading({
        features: [{ id: 'f', title: 'F', mark: 'unchanged', changed: [] }],
        questions: [{ id: 'q', question: 'Q?', answers: ['A'], featureId: 'f' }],
      }),
    )
    expect(view.features.f).toMatchObject({ mark: 'unchanged', markLabel: '', tone: 'muted' })
    expect(view.features.f?.questions.map((q) => q.id)).toEqual(['q'])
  })

  it('adds the new features after the story’s own, numbered on, with their descriptions', () => {
    const { newFeatures } = storyPlanReviewView(BIG)
    expect(newFeatures.map((f) => [f.id, f.title, f.description, f.index, f.markLabel])).toEqual([
      ['retry', 'Retry a flaky check once', 'One retry before it fails.', 5, 'New feature'],
      ['times', 'Report check times', '', 6, 'New feature'],
    ])
    expect(newFeatures[0]?.questions.map((q) => q.id)).toEqual(['q1'])
    expect(newFeatures[0]).not.toHaveProperty('changes')
  })
})

describe('storyPlanReviewView — the questions', () => {
  it('offers each ready answer as a row with what it does, the recommended one picked until the person picks', () => {
    const q1 = storyPlanReviewView(BIG).newFeatures[0]?.questions[0]
    expect(q1).toEqual({
      id: 'q1',
      question: 'Which checks get the retry?',
      answered: false,
      options: [
        {
          text: 'Only flaky ones',
          effect: 'A flaky check gets one more try.',
          recommended: true,
          picked: true,
        },
        { text: 'Every check', effect: 'Runs take longer.', recommended: false, picked: false },
      ],
      sending: false,
    })
  })

  it('picks the person’s answer, and shows it on its way', () => {
    const q2 = storyPlanReviewView(BIG, { q2: 'Keep it' }).features.watcher?.questions[0]
    expect(q2?.answered).toBe(true)
    expect(q2?.sending).toBe(true)
    expect(q2?.options.map((o) => [o.text, o.picked, o.effect])).toEqual([
      ['Drop it', false, undefined],
      ['Keep it', true, undefined],
    ])
  })

  it('keeps the person’s own words apart, with no ready answer picked', () => {
    const [q3] = storyPlanReviewView(BIG).storyQuestions
    expect(q3?.own).toBe('Next week instead')
    expect(q3?.options.every((o) => !o.picked)).toBe(true)
  })

  it('asks about the story as a whole a question on no feature, or on one the plan does not have', () => {
    const view = storyPlanReviewView(
      reading({
        features: [],
        questions: [
          { id: 'a', question: 'A?', answers: [] },
          { id: 'b', question: 'B?', answers: ['X'], featureId: 'gone' },
        ],
      }),
    )
    expect(view.storyQuestions.map((q) => [q.id, q.options.length])).toEqual([
      ['a', 0],
      ['b', 1],
    ])
  })
})

describe('storyPlanReviewStage', () => {
  it('waits for the person at the gate', () => {
    expect(storyPlanReviewStage('ready', undefined)).toBe('waiting')
  })

  it.each([
    ['approve', 'approved'],
    ['reject', 'rejected'],
    ['request-changes', 'revising'],
  ] as const)('shows %s as decided the moment it is sent', (choice, stage) => {
    expect(storyPlanReviewStage('ready', choice)).toBe(stage)
  })

  it.each(['planning', 'revising', 'approved', 'rejected', 'stopped'] as const)(
    'follows the run at %s',
    (phase) => {
      expect(storyPlanReviewStage(phase, undefined)).toBe(phase)
    },
  )
})

describe('storyPlanReviewButtons', () => {
  it('orders the gate’s answers Reject, Request changes, Approve plan, keeping how each is sent', () => {
    const buttons = storyPlanReviewButtons(storyPlanDecisions('ready', 'approve'))
    expect(buttons.map((b) => [b.choice, b.label, b.variant, b.pending, b.disabled])).toEqual([
      ['reject', 'Reject', 'ghost', false, true],
      ['request-changes', 'Request changes', 'secondary', false, true],
      ['approve', 'Approve plan', 'primary', true, true],
    ])
    expect(buttons.map((b) => [b.takesNote, b.confirms])).toEqual([
      [false, true],
      [true, false],
      [false, false],
    ])
  })

  it('has none while the plan is not at its gate', () => {
    expect(storyPlanReviewButtons(storyPlanDecisions('planning', undefined))).toEqual([])
  })
})

describe('storyPlanReviewListEmpty', () => {
  it('is empty only with no feature of the story shown and no new feature from the plan', () => {
    expect(storyPlanReviewListEmpty(undefined, 0)).toBe(true)
    expect(storyPlanReviewListEmpty(undefined, 2)).toBe(false)
    expect(storyPlanReviewListEmpty(storyPlanReviewView(reading()), 0)).toBe(true)
    expect(storyPlanReviewListEmpty(storyPlanReviewView(BIG), 0)).toBe(false)
    expect(storyPlanReviewListEmpty(storyPlanReviewView(BIG), 3)).toBe(false)
  })

  it('is not empty on a story with no features yet while the plan adds some', () => {
    const view = storyPlanReviewView(
      reading({ features: [{ id: 'first', title: 'First', mark: 'new', changed: [] }] }),
    )
    expect(storyPlanReviewListEmpty(view, 0)).toBe(false)
  })
})

describe('storyPlanTargetFeature', () => {
  const view = storyPlanReviewView(BIG)

  it('is the feature a jump lands on, of the story or added by the plan', () => {
    expect(storyPlanTargetFeature(view, 'feature:tests')).toBe('tests')
    expect(storyPlanTargetFeature(view, 'feature:retry')).toBe('retry')
  })

  it('is the feature whose row holds the question a jump lands on', () => {
    expect(storyPlanTargetFeature(view, 'question:q2')).toBe('watcher')
    expect(storyPlanTargetFeature(view, 'question:q1')).toBe('retry')
  })

  it('is no feature for the Overview, a question about the story, or no plan', () => {
    expect(storyPlanTargetFeature(view, STORY_PLAN_OVERVIEW_TARGET)).toBeUndefined()
    expect(storyPlanTargetFeature(view, 'question:q3')).toBeUndefined()
    expect(storyPlanTargetFeature(view, 'feature:docs')).toBeUndefined()
    expect(storyPlanTargetFeature(undefined, 'feature:tests')).toBeUndefined()
  })
})

describe('storyPlanReviewShows', () => {
  const view = storyPlanReviewView(BIG)

  it('always shows a feature the plan marks or asks about', () => {
    expect(storyPlanReviewShows(view, 'tests', true, false)).toBe(true)
    expect(storyPlanReviewShows(view, 'watcher', false, false)).toBe(true)
  })

  it('hides the rest while only what the plan changes shows, else follows the list’s filters', () => {
    expect(storyPlanReviewShows(view, 'docs', true, true)).toBe(false)
    expect(storyPlanReviewShows(view, 'docs', false, true)).toBe(true)
    expect(storyPlanReviewShows(view, 'docs', false, false)).toBe(false)
  })

  it('follows the list’s filters while no plan waits', () => {
    expect(storyPlanReviewShows(undefined, 'tests', true, false)).toBe(false)
    expect(storyPlanReviewShows(undefined, 'docs', true, true)).toBe(true)
  })
})

describe('targets', () => {
  it('names a feature and a question apart', () => {
    expect(storyPlanFeatureTarget('f')).toBe('feature:f')
    expect(storyPlanQuestionTarget('f')).toBe('question:f')
  })
})
