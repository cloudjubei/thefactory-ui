import type { StoryPlanReading } from 'thefactory-tools/types'

import { storyPlanDecisions } from './storyPlanGate'
import {
  storyPlanReviewButtons,
  storyPlanReviewShows,
  storyPlanReviewView,
} from './storyPlanReview'
import { STORY_PLAN_REVIEW_HIDDEN_LINE, STORY_PLAN_REVIEW_STAGES } from './storyPlanReviewConstants'
import type { StoryPlanReview, StoryPlanReviewRun } from './storyPlanReviewTypes'

const T = '2026-12-01T00:00:00.000Z'

/** A story's plan waiting at its gate, of every shape the story page shows: for tests. */
export const STORY_PLAN_REVIEW_READING: StoryPlanReading = {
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
    spec: [{ field: 'plan', after: 'Fix the failing tests first.' }],
    features: [
      { id: 'docs', title: 'Docs', mark: 'unchanged', changed: [] },
      { id: 'tests', title: 'Unit tests failing', mark: 'changed', changed: ['acceptance'] },
      { id: 'watcher', title: 'Watcher rework', mark: 'dropped', changed: [] },
      { id: 'retry', title: 'Retry a flaky check once', mark: 'new', changed: [] },
    ],
    questions: [
      {
        id: 'q-retry',
        question: 'Which checks get the retry?',
        answers: ['Only flaky ones', 'Every check'],
        effects: ['A flaky check gets one more try.', 'Runs take longer.'],
        featureId: 'retry',
      },
      { id: 'q-story', question: 'Ship this week?', answers: [] },
    ],
    changeRequests: [],
    notReady: [],
  },
  planned: {
    id: 's1',
    title: 'Ongoing improvements',
    description: '',
    status: 'pending',
    features: [
      {
        id: 'retry',
        title: 'Retry a flaky check once',
        description: 'One retry before it fails.',
        context: [],
        status: 'pending',
        createdAt: T,
        updatedAt: T,
      },
    ],
    createdAt: T,
    updatedAt: T,
  },
  featureChanges: [
    {
      featureId: 'tests',
      title: 'Unit tests failing',
      mark: 'changed',
      fields: [{ field: 'acceptance', after: 'Main passes twice in a row.' }],
    },
  ],
}

const noop = () => undefined

/** A story page's plan review over a reading, waiting for the person, every action a no-op unless given: for tests and scenes. */
export function storyPlanReviewOf(
  reading: StoryPlanReading = STORY_PLAN_REVIEW_READING,
  over: Partial<StoryPlanReview> = {},
): StoryPlanReview {
  const view = storyPlanReviewView(reading)
  const only = over.only ?? true
  return {
    runId: 'plan-run',
    stage: 'waiting',
    waiting: true,
    view,
    title: STORY_PLAN_REVIEW_STAGES.waiting.title,
    buttons: storyPlanReviewButtons(storyPlanDecisions('ready', undefined)),
    decide: noop,
    noteOpen: false,
    setNoteOpen: noop,
    note: '',
    setNote: noop,
    only,
    setOnly: noop,
    isOpen: () => false,
    toggleOpen: noop,
    overviewOpen: false,
    toggleOverview: noop,
    isOwnOpen: () => false,
    setOwnOpen: noop,
    flash: undefined,
    jump: noop,
    answer: noop,
    keepBuilt: noop,
    shows: (featureId, passes) => storyPlanReviewShows(view, featureId, only, passes),
    ...(only && view.hidden > 0 ? { hiddenLine: STORY_PLAN_REVIEW_HIDDEN_LINE(view.hidden) } : {}),
    error: null,
    ...over,
  }
}

/** A story's planning run, waiting since `at`: for tests. */
export function storyPlanRunAt(storyId: string, at: number): StoryPlanReviewRun {
  return {
    id: `plan-${storyId}`,
    projectId: 'p1',
    storyId,
    status: 'parked',
    park: { reason: 'gate', stepId: 'plan-gate', message: 'Decide', parkedAt: at },
    ledger: [],
    updatedAt: at,
  }
}
