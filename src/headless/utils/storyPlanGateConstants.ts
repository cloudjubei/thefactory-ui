import type {
  StoryPlanFeatureMark,
  StoryPlanFeatureField,
  StoryPlanStoryField,
} from 'thefactory-tools/types'

import type { StoryPlanLayout, StoryPlanRunPhase } from './storyPlanGateTypes'
import type { ProcessStatusTone } from './processView'

/** The gate step that decides a plan. */
export const PLAN_GATE_KIND = 'plan'

export const STORY_PLAN_MARK_LABELS: Record<StoryPlanFeatureMark, string> = {
  new: 'New',
  changed: 'Changed',
  dropped: 'Dropped',
  unchanged: 'Unchanged',
}

/** The order the gate lists features in: what the plan adds first, what it leaves alone last. */
export const STORY_PLAN_MARK_ORDER: readonly StoryPlanFeatureMark[] = [
  'new',
  'changed',
  'dropped',
  'unchanged',
]

export const STORY_PLAN_STORY_FIELD_LABELS: Record<StoryPlanStoryField, string> = {
  description: 'Spec',
  plan: 'Plan',
  proofPlan: 'Proof plan',
  blockers: 'Blockers',
}

export const STORY_PLAN_FEATURE_FIELD_LABELS: Record<StoryPlanFeatureField, string> = {
  title: 'title',
  description: 'description',
  kind: 'kind',
  acceptance: 'acceptance',
  plan: 'plan',
  context: 'context files',
  proofPlan: 'proof plan',
  blockers: 'blockers',
}

export const STORY_PLAN_LAYOUT_LABELS: Record<StoryPlanLayout, string> = {
  changes: 'Changes',
  'side-by-side': 'Before / after',
}

export const STORY_PLAN_PHASE_LINES: Record<StoryPlanRunPhase, string> = {
  planning: 'Planning: a planner is drafting the story’s plan.',
  revising: 'Revising: the planner is changing the plan as you asked.',
  ready: 'Plan ready: approve it to start the implementation.',
  approved: 'Plan approved: the implementation is starting.',
  rejected: 'Plan rejected: the story stays as it was.',
  stopped: 'Planning stopped: the story stays as it was.',
}

export const STORY_PLAN_GATE_COPY = {
  title: 'The story after the plan',
  noFeatures: 'No features',
  empty: '—',
  recommended: 'Recommended',
  questions: 'Questions',
  spec: 'Spec changes',
  features: 'Features',
  notReady: 'Still missing after the plan',
  changeRequests: 'You asked for',
  alreadyBuilt: 'Already built',
  wholeStory: 'The story',
  before: 'Before',
  after: 'After',
  loading: 'Reading the plan…',
  answerFailed: 'The answer did not save. Try again.',
  keepFailed: 'Your pick did not save. Try again.',
  dropIt: 'Drop it',
  keepIt: 'Keep it',
  dropped: 'Dropped',
  dropOrKeep: 'Drop or keep',
  readFailed: 'The plan could not be read.',
} as const

/** The status tone each feature mark is drawn in, on every client. */
export const STORY_PLAN_MARK_TONES: Record<StoryPlanFeatureMark, ProcessStatusTone> = {
  new: 'review',
  changed: 'on_hold',
  dropped: 'stuck',
  unchanged: 'empty',
}

/** Above Approve: the open questions that will take their recommended answer. */
export const STORY_PLAN_OPEN_QUESTIONS_LINE = (count: number): string =>
  count === 1
    ? '1 open question will take its recommended answer.'
    : `${count} open questions will take their recommended answer.`

export const STORY_PLAN_REJECT_CONFIRM = {
  question: 'Reject the plan? It is discarded and the story stays as it was.',
  confirm: 'Reject',
  cancel: 'Keep it',
} as const
