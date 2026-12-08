import type { Story, StoryPlanReading } from 'thefactory-tools/types'

const T = '2026-11-30T09:00:00.000Z'

const feature = (id: string, title: string) => ({
  id,
  title,
  status: 'pending' as const,
  description: '',
  context: ['src/theme/tokens.ts'],
  acceptance: 'Works in both themes.',
  plan: '1. Build it.',
  createdAt: T,
  updatedAt: T,
})

const PLANNED: Story = {
  id: 'story-dark-mode',
  title: 'Dark mode for the app',
  description: 'People asked to read at night without glare.',
  plan: '1. Theme tokens. 2. Settings toggle. 3. Icons.',
  status: 'pending',
  features: [
    feature('f-tokens', 'Theme tokens for both themes'),
    feature('f-icons', 'Icons readable on dark'),
    feature('f-toggle', 'Settings toggle'),
  ],
  createdAt: T,
  updatedAt: T,
}

/** A plan ready at its gate: a new feature, a changed one, a dropped one, one left alone, and two questions. */
export const PLAN_READY: StoryPlanReading = {
  draft: {
    storyId: PLANNED.id,
    runId: 'run-plan-dark-mode',
    story: { plan: PLANNED.plan },
    features: [],
    questions: [],
    changeRequests: [],
    createdAt: T,
    updatedAt: T,
  },
  view: {
    storyId: PLANNED.id,
    runId: 'run-plan-dark-mode',
    spec: [
      {
        field: 'description',
        before: 'Dark mode.',
        after: 'People asked to read at night without glare.',
      },
      { field: 'plan', before: undefined, after: PLANNED.plan },
    ],
    features: [
      {
        id: 'f-tokens',
        title: 'Theme tokens for both themes',
        mark: 'changed',
        changed: ['acceptance', 'context', 'proofPlan'],
      },
      { id: 'f-palette', title: 'Hand-picked dark palette', mark: 'dropped', changed: [] },
      { id: 'f-icons', title: 'Icons readable on dark', mark: 'unchanged', changed: [] },
      { id: 'f-toggle', title: 'Settings toggle', mark: 'new', changed: [] },
    ],
    questions: [
      {
        id: 'q-system',
        question: 'Should the app follow the phone’s theme by default?',
        answers: ['Follow the phone', 'Start light', 'Start dark'],
        featureId: 'f-toggle',
      },
      {
        id: 'q-flag',
        question: 'Ship it behind a flag first?',
        answers: ['No, ship to everyone', 'Yes, behind a flag'],
        answer: 'Yes, behind a flag',
      },
    ],
    changeRequests: [],
    notReady: [],
  },
  planned: PLANNED,
  featureChanges: [],
}

/** The plan while the planner drafts it: the spec so far, one feature changed. */
export const PLAN_DRAFTING: StoryPlanReading = {
  ...PLAN_READY,
  view: {
    ...PLAN_READY.view,
    spec: PLAN_READY.view.spec.slice(0, 1),
    features: [
      {
        id: 'f-tokens',
        title: 'Theme tokens for both themes',
        mark: 'changed',
        changed: ['acceptance'],
      },
      { id: 'f-palette', title: 'Hand-picked dark palette', mark: 'unchanged', changed: [] },
      { id: 'f-icons', title: 'Icons readable on dark', mark: 'unchanged', changed: [] },
    ],
    questions: [],
    notReady: [
      { kind: 'plan', message: 'The story has no plan.' },
      {
        kind: 'acceptance',
        featureId: 'f-icons',
        message: 'Feature "Icons readable on dark" says nothing of what done means.',
      },
    ],
  },
}

/** The plan sent back with a note, the planner revising it. */
export const PLAN_REVISING: StoryPlanReading = {
  ...PLAN_READY,
  view: {
    ...PLAN_READY.view,
    changeRequests: [{ note: 'Keep the hand-picked palette: design signed it off.', at: T }],
  },
}

const APPROVAL_AT = Date.UTC(2026, 11, 2, 9, 41)

/** The story's planning run, approved at its gate, and the implementation it started. */
export const PLAN_APPROVED_RUNS = [
  {
    id: PLAN_READY.view.runId,
    projectId: 'overseer-web',
    storyId: PLAN_READY.view.storyId,
    status: 'succeeded' as const,
    input: {},
    ledger: [
      {
        stepId: 'plan-gate',
        override: { choice: 'approve' as const, at: APPROVAL_AT, decidedBy: 'person' as const },
      },
    ],
  },
  {
    id: 'run-build-dark-mode-app',
    projectId: 'overseer-web',
    storyId: PLAN_READY.view.storyId,
    status: 'running' as const,
    input: { plannedBy: PLAN_READY.view.runId },
    ledger: [],
  },
] as never[]
