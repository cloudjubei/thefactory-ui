import type {
  StoryPlanBuiltBy,
  StoryPlanFeatureMark,
  StoryPlanReading,
  StoryPlanStoryField,
} from 'thefactory-tools/types'

import type { StopFindingEvidenceView } from './stopFindingTypes'

/** One story field the plan changes, in words. */
export type StoryPlanSpecRow = {
  field: StoryPlanStoryField
  label: string
  before: string
  after: string
}

/** One feature as the plan leaves it, with what changed on a changed one. */
export type StoryPlanFeatureRow = {
  id: string
  title: string
  mark: StoryPlanFeatureMark
  markLabel: string
  /** With `changed`: the fields it changes, in words; else empty. */
  changed: string
}

/** One ready answer to a plan question. */
export type StoryPlanAnswerChip = {
  text: string
  recommended: boolean
  picked: boolean
}

/** One plan question with its ready answers: the recommended one is picked until the person picks. */
export type StoryPlanQuestionRow = {
  id: string
  question: string
  /** The feature it is about; absent for the story as a whole. */
  about?: string
  answers: StoryPlanAnswerChip[]
  /** Whether the person picked an answer. */
  answered: boolean
}

/** A feature in the before/after layout. */
export type StoryPlanSideRow = { id: string; title: string; mark: StoryPlanFeatureMark }

/**
 * Work found already built: the feature, or the story as a whole, and where it
 * is; who found it, its evidence as chips, and whether approving drops it — a
 * feature not kept; never the story as a whole.
 */
export type StoryPlanBuiltRow = {
  featureId?: string
  about: string
  evidence: string
  by: StoryPlanBuiltBy
  chips: StopFindingEvidenceView[]
  drop: boolean
}

/** The plan gate: the story as it would be after the plan. */
export type StoryPlanGateView = {
  summary: string
  spec: StoryPlanSpecRow[]
  features: StoryPlanFeatureRow[]
  questions: StoryPlanQuestionRow[]
  notReady: string[]
  changeRequests: string[]
  sideBySide: { before: StoryPlanSideRow[]; after: StoryPlanSideRow[] }
  /** What the planner found already built, first on the gate. */
  built: StoryPlanBuiltRow[]
  /** Above Approve: how many open questions will take their recommended answer; absent when none will. */
  openQuestionsLine?: string
}

/** One of the plan gate's answers as the story and the run offer it. */
export type StoryPlanDecision = {
  choice: 'approve' | 'request-changes' | 'reject'
  label: string
  detail: string
  primary: boolean
  /** It is the answer on its way. */
  pending: boolean
  /** An answer is on its way: pressing sends nothing. */
  disabled: boolean
  /** It is sent with the person's note. */
  takesNote: boolean
  /** It ends the planning: asked to confirm first. */
  confirms: boolean
}

/** How the plan gate lays the features out: a list of changes, or before and after side by side. */
export type StoryPlanLayout = 'changes' | 'side-by-side'

/** Where a planning run stands, as the story and the run show it. */
export type StoryPlanRunPhase =
  | 'planning'
  | 'revising'
  | 'ready'
  | 'approved'
  | 'rejected'
  | 'stopped'

/** What a story's plan store holds. */
export type StoryPlanState = {
  reading: StoryPlanReading | undefined
  /** Whether the plan was read at least once. */
  loaded: boolean
  error: string | null
  /** The answers on their way, by question id. */
  answering: Record<string, string>
}
