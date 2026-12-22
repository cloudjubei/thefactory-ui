import { describe, expect, it } from 'vitest'
import type { Story, StoryPlanReading } from 'thefactory-tools/types'

import {
  isPlanGateStep,
  isStoryPlanningRun,
  storyPlanDecisions,
  storyPlanningRunOf,
  storyPlanGateView,
  storyPlanPhaseReads,
  storyPlanRunPhase,
  withPlanBuiltKeep,
  withPlanQuestionAnswer,
} from './storyPlanGate'
import { STORY_PLAN_GATE_COPY } from './storyPlanGateConstants'

const T = '2026-11-01T00:00:00.000Z'
const feature = (id: string, title: string) => ({
  id,
  title,
  status: 'pending' as const,
  description: '',
  context: [],
  createdAt: T,
  updatedAt: T,
})

const planned: Story = {
  id: 's1',
  title: 'Dark mode',
  description: 'Why',
  plan: '1. New',
  status: 'pending',
  features: [feature('f1', 'Theme tokens'), feature('n1', 'Settings toggle')],
  createdAt: T,
  updatedAt: T,
}

const reading = (over: Partial<StoryPlanReading['view']> = {}): StoryPlanReading => ({
  draft: {
    storyId: 's1',
    runId: 'plan-run',
    story: {},
    features: [],
    questions: [],
    changeRequests: [],
    createdAt: T,
    updatedAt: T,
  },
  view: {
    storyId: 's1',
    runId: 'plan-run',
    spec: [
      { field: 'plan', before: '1. Old', after: '1. New' },
      { field: 'blockers', before: undefined, after: ['s9'] },
      {
        field: 'proofPlan',
        before: { kinds: ['unit-tests'] },
        after: { kinds: ['screenshot', 'unit-tests'] },
      },
    ],
    features: [
      { id: 'f1', title: 'Theme tokens', mark: 'changed', changed: ['acceptance', 'context'] },
      { id: 'f2', title: 'Old palette', mark: 'dropped', changed: [] },
      { id: 'f3', title: 'Icons', mark: 'unchanged', changed: [] },
      { id: 'n1', title: 'Settings toggle', mark: 'new', changed: [] },
    ],
    questions: [
      { id: 'q1', question: 'Follow the system theme?', answers: ['Yes', 'No'], featureId: 'n1' },
      { id: 'q2', question: 'Ship behind a flag?', answers: ['No', 'Yes'], answer: 'Yes' },
    ],
    changeRequests: [{ note: 'Split the tokens feature', at: T }],
    notReady: [
      { kind: 'context', featureId: 'n1', message: 'Feature "Settings toggle" names no context.' },
    ],
    ...over,
  },
  planned,
  featureChanges: [],
})

describe('isPlanGateStep', () => {
  it('is a gate that decides a plan', () => {
    expect(isPlanGateStep({ kind: 'gate', gateKind: 'plan' })).toBe(true)
    expect(isPlanGateStep({ kind: 'gate' })).toBe(false)
    expect(isPlanGateStep({ kind: 'agent', gateKind: 'plan' })).toBe(false)
    expect(isPlanGateStep(undefined)).toBe(false)
  })
})

describe('storyPlanGateView', () => {
  const view = storyPlanGateView(reading())

  it('sums the plan up by how it leaves the features, naming only what there is', () => {
    expect(view.summary).toBe('1 new · 1 changed · 1 dropped · 1 unchanged')
    expect(storyPlanGateView(reading({ features: [] })).summary).toBe(
      STORY_PLAN_GATE_COPY.noFeatures,
    )
  })

  it('shows each spec change with its before and after in words', () => {
    expect(view.spec).toEqual([
      { field: 'plan', label: 'Plan', before: '1. Old', after: '1. New' },
      { field: 'blockers', label: 'Blockers', before: '—', after: 's9' },
      {
        field: 'proofPlan',
        label: 'Proof plan',
        before: 'unit-tests',
        after: 'screenshot, unit-tests',
      },
    ])
  })

  it('marks each feature, naming what changed on a changed one', () => {
    expect(view.features).toEqual([
      { id: 'n1', title: 'Settings toggle', mark: 'new', markLabel: 'New', changed: '' },
      {
        id: 'f1',
        title: 'Theme tokens',
        mark: 'changed',
        markLabel: 'Changed',
        changed: 'Acceptance, context files',
      },
      { id: 'f2', title: 'Old palette', mark: 'dropped', markLabel: 'Dropped', changed: '' },
      { id: 'f3', title: 'Icons', mark: 'unchanged', markLabel: 'Unchanged', changed: '' },
    ])
  })

  it('offers each question’s ready answers, the recommended first and the picked one marked', () => {
    expect(view.questions).toEqual([
      {
        id: 'q1',
        question: 'Follow the system theme?',
        about: 'Settings toggle',
        answers: [
          { text: 'Yes', recommended: true, picked: true },
          { text: 'No', recommended: false, picked: false },
        ],
        answered: false,
      },
      {
        id: 'q2',
        question: 'Ship behind a flag?',
        answers: [
          { text: 'No', recommended: true, picked: false },
          { text: 'Yes', recommended: false, picked: true },
        ],
        answered: true,
      },
    ])
  })

  it('keeps a written answer the ready ones do not hold, picked', () => {
    const own = storyPlanGateView(
      reading({ questions: [{ id: 'q3', question: 'Name?', answers: ['A'], answer: 'Mine' }] }),
    )
    expect(own.questions[0]?.answers).toEqual([
      { text: 'A', recommended: true, picked: false },
      { text: 'Mine', recommended: false, picked: true },
    ])
  })

  it('carries what the planned story would still lack and the notes that sent it back', () => {
    expect(view.notReady).toEqual(['Feature "Settings toggle" names no context.'])
    expect(view.changeRequests).toEqual(['Split the tokens feature'])
  })

  it('lays the features out before and after, side by side', () => {
    expect(view.sideBySide).toEqual({
      before: [
        { id: 'f1', title: 'Theme tokens', mark: 'changed' },
        { id: 'f2', title: 'Old palette', mark: 'dropped' },
        { id: 'f3', title: 'Icons', mark: 'unchanged' },
      ],
      after: [
        { id: 'f1', title: 'Theme tokens', mark: 'changed' },
        { id: 'f3', title: 'Icons', mark: 'unchanged' },
        { id: 'n1', title: 'Settings toggle', mark: 'new' },
      ],
    })
  })
})

describe('storyPlanGateView — work already built', () => {
  it('lists what the planner found already built, by feature or the story, with where it is', () => {
    const view = storyPlanGateView(
      reading({
        built: [
          { featureId: 'f1', evidence: 'On dev in 4f2a.', at: T },
          { evidence: 'All of it ships on dev.', at: T },
        ],
      }),
    )
    expect(view.built).toEqual([
      {
        featureId: 'f1',
        about: 'Theme tokens',
        evidence: 'On dev in 4f2a.',
        by: 'planner',
        chips: [],
        drop: true,
      },
      {
        about: STORY_PLAN_GATE_COPY.wholeStory,
        evidence: 'All of it ships on dev.',
        by: 'planner',
        chips: [],
        drop: false,
      },
    ])
  })

  it('carries who found it, its evidence as chips that open what they point at, and the person’s keep', () => {
    const link = {
      kind: 'commit' as const,
      ref: 'c1',
      label: 'dev @ c1',
      lines: ['Pricing', '2026-12-03'],
    }
    const view = storyPlanGateView(
      reading({
        built: [
          { featureId: 'f1', evidence: 'On dev since c1.', at: T, by: 'manager', links: [link] },
          {
            featureId: 'f2',
            evidence: 'x',
            at: T,
            keep: true,
            links: [{ kind: 'file', ref: 'a.ts:3' }],
          },
        ],
      }),
    )
    expect(view.built[0]).toMatchObject({
      by: 'manager',
      drop: true,
      chips: [
        {
          kind: 'commit',
          ref: 'c1',
          label: 'dev @ c1',
          head: 'dev @ c1',
          lines: ['Pricing', '2026-12-03'],
        },
      ],
    })
    expect(view.built[1]).toMatchObject({
      drop: false,
      chips: [{ kind: 'file', ref: 'a.ts:3', label: 'a.ts:3', head: 'a.ts:3', lines: [] }],
    })
  })

  it('lists nothing when the planner flagged nothing, or its host keeps no flags', () => {
    expect(storyPlanGateView(reading()).built).toEqual([])
    expect(storyPlanGateView(reading({ built: undefined })).built).toEqual([])
  })
})

describe('withPlanBuiltKeep', () => {
  it('shows the person’s keep, and dropping again, on the plan at once', () => {
    const built = [{ featureId: 'f1', evidence: 'On dev.', at: T }]
    const base = reading({ built })
    const r = { ...base, draft: { ...base.draft, built } }
    const kept = withPlanBuiltKeep(r, 'f1', true)
    expect(kept.view.built).toEqual([{ featureId: 'f1', evidence: 'On dev.', at: T, keep: true }])
    expect(kept.draft.built).toEqual(kept.view.built)
    const dropped = withPlanBuiltKeep(kept, 'f1', false)
    expect(dropped.view.built).toEqual([{ featureId: 'f1', evidence: 'On dev.', at: T }])
    expect(withPlanBuiltKeep(r, 'nope', true).view.built).toEqual(r.view.built)
  })
})

describe('withPlanQuestionAnswer', () => {
  it('shows the answer at once on the question, leaving the others', () => {
    const answered = withPlanQuestionAnswer(reading(), 'q1', 'No')
    expect(answered.view.questions.map((q) => q.answer)).toEqual(['No', 'Yes'])
    expect(answered.draft.questions).toEqual([])
  })
})

describe('storyPlanRunPhase', () => {
  const run = (over: object) => ({ status: 'running', ledger: [], ...over }) as never

  it('says what a planning run is doing', () => {
    expect(storyPlanRunPhase(run({}))).toBe('planning')
    expect(
      storyPlanRunPhase(
        run({
          ledger: [{ stepId: 'plan-gate', override: { choice: 'request-changes', note: 'x' } }],
        }),
      ),
    ).toBe('revising')
    expect(
      storyPlanRunPhase(run({ status: 'parked', park: { reason: 'gate', stepId: 'plan-gate' } })),
    ).toBe('ready')
    expect(storyPlanRunPhase(run({ status: 'succeeded' }))).toBe('approved')
    expect(
      storyPlanRunPhase(
        run({
          status: 'failed',
          ledger: [{ stepId: 'plan-gate', override: { choice: 'reject' } }],
        }),
      ),
    ).toBe('rejected')
    expect(storyPlanRunPhase(run({ status: 'failed' }))).toBe('stopped')
    expect(storyPlanRunPhase(run({ status: 'cancelled' }))).toBe('stopped')
  })
})

describe('isStoryPlanningRun', () => {
  it('is a run whose plan ends at a plan gate', () => {
    const plan = (steps: object[]) => ({ plan: { steps } }) as never
    expect(
      isStoryPlanningRun(
        plan([
          { id: 'plan', kind: 'agent' },
          { id: 'plan-gate', kind: 'gate', gateKind: 'plan' },
        ]),
      ),
    ).toBe(true)
    expect(isStoryPlanningRun(plan([{ id: 'sign-off', kind: 'gate' }]))).toBe(false)
  })
})

describe('storyPlanPhaseReads', () => {
  it('reads a plan while the run plans or waits, never once it ended', () => {
    expect(
      ['planning', 'revising', 'ready', undefined].map((p) => storyPlanPhaseReads(p as never)),
    ).toEqual([true, true, true, true])
    expect(['approved', 'rejected', 'stopped'].map((p) => storyPlanPhaseReads(p as never))).toEqual(
      [false, false, false],
    )
  })
})

describe('storyPlanGateView — open questions at approval', () => {
  it('says how many open questions will take their recommended answer', () => {
    expect(storyPlanGateView(reading()).openQuestionsLine).toBe(
      '1 open question will take its recommended answer.',
    )
    const two = reading({
      questions: [
        { id: 'a', question: 'A?', answers: ['x'] },
        { id: 'b', question: 'B?', answers: ['y'] },
        { id: 'c', question: 'C?', answers: [] },
      ],
    })
    expect(storyPlanGateView(two).openQuestionsLine).toBe(
      '2 open questions will take their recommended answer.',
    )
    const none = reading({ questions: [{ id: 'q', question: 'Q?', answers: ['x'], answer: 'x' }] })
    expect(storyPlanGateView(none).openQuestionsLine).toBeUndefined()
  })
})

describe('storyPlanDecisions', () => {
  it('offers the gate’s three answers while the plan waits there, approval first', () => {
    expect(
      storyPlanDecisions('ready', undefined).map((d) => [d.choice, d.label, d.primary, d.disabled]),
    ).toEqual([
      ['approve', 'Approve & start', true, false],
      ['request-changes', 'Request changes', false, false],
      ['reject', 'Reject', false, false],
    ])
  })

  it('shows the one on its way and holds the others, so a second press sends nothing', () => {
    const sent = storyPlanDecisions('ready', 'approve')
    expect(sent.map((d) => [d.choice, d.pending, d.disabled])).toEqual([
      ['approve', true, true],
      ['request-changes', false, true],
      ['reject', false, true],
    ])
  })

  it('offers nothing while the plan is not at its gate', () => {
    for (const phase of ['planning', 'revising', 'approved', 'rejected', 'stopped'] as const) {
      expect(storyPlanDecisions(phase, undefined)).toEqual([])
    }
  })

  it('asks a note of a request for changes and a confirmation of a rejection', () => {
    const [, changes, reject] = storyPlanDecisions('ready', undefined)
    expect(changes?.takesNote).toBe(true)
    expect(reject?.confirms).toBe(true)
  })
})

describe('storyPlanningRunOf', () => {
  const PLAN = { steps: [{ id: 'plan-gate', kind: 'gate', gateKind: 'plan' }] }
  const run = (id: string, storyId: string, status: string, plan: object = PLAN) =>
    ({ id, storyId, status, plan }) as never

  it('is the story’s planning run while it plans or waits at its gate', () => {
    const runs = [
      run('impl', 's1', 'running', { steps: [] }),
      run('old', 's1', 'failed'),
      run('other', 's2', 'parked'),
      run('live', 's1', 'parked'),
    ]
    expect(storyPlanningRunOf(runs, 's1')).toBe(runs[3])
    expect(storyPlanningRunOf(runs, 's3')).toBeUndefined()
    expect(storyPlanningRunOf([run('done', 's1', 'succeeded')], 's1')).toBeUndefined()
  })
})
