import type { ProcessRun, StoryPlanFeatureMark } from 'thefactory-tools/types'

import type { ListReveal } from './listReorderTypes'
import type { PlanGateFeatureView } from './planGateChangesTypes'
import type { StoryPlanBuiltRow, StoryPlanDecision, StoryPlanSpecRow } from './storyPlanGateTypes'

/** The colour a plan count and mark are drawn in: a status tone, or muted grey. */
export type StoryPlanReviewTone = 'review' | 'on_hold' | 'stuck' | 'muted'

/** Where a count or the questions line jumps to: `feature:<id>`, `question:<id>` or `overview`. */
export type StoryPlanReviewTarget = string

/** What a count on the strip's second line counts. */
export type StoryPlanReviewCountKey = 'built' | 'new' | 'changed' | 'dropped' | 'spec' | 'unchanged'

/** One count on the strip's second line: coloured text, jumping to its first item when it has one. */
export type StoryPlanReviewCount = {
  key: StoryPlanReviewCountKey
  label: string
  tone: StoryPlanReviewTone
  target?: StoryPlanReviewTarget
}

/** One ready answer to a planner question, as a row to pick. */
export type StoryPlanAnswerOption = {
  text: string
  /** What happens if the person picks it, when the planner said. */
  effect?: string
  recommended: boolean
  picked: boolean
}

/** A planner question as the story page asks it: its answers as rows, or the person's own words. */
export type StoryPlanReviewQuestion = {
  id: string
  question: string
  /** The person picked or wrote an answer. */
  answered: boolean
  options: StoryPlanAnswerOption[]
  /** The person's own words, when their answer is none of the ready ones. */
  own?: string
  /** An answer is on its way. */
  sending: boolean
}

/** What the plan does to one feature of the story, as its row shows it while the plan waits. */
export type StoryPlanReviewFeature = {
  id: string
  mark: StoryPlanFeatureMark
  /** The mark beside its title; empty on a feature the plan leaves as it is. */
  markLabel: string
  tone: StoryPlanReviewTone
  /** On a changed feature: what it changes, e.g. "Acceptance written · Plan changed"; else empty. */
  changeLine: string
  /** Each field the plan drafts, before and after, when it changes any. */
  changes?: PlanGateFeatureView
  questions: StoryPlanReviewQuestion[]
  /** Found already built: `dropping` while approving would drop it, not once the person keeps it. */
  built?: { dropping: boolean }
}

/** A feature the plan adds, shown in place after the story's own. */
export type StoryPlanReviewNewFeature = StoryPlanReviewFeature & {
  title: string
  description: string
  /** Its number on the story once the plan is approved. */
  index: number
}

/** What the plan changes on the story itself, marked on Overview. */
export type StoryPlanReviewOverview = {
  markLabel: string
  spec: StoryPlanSpecRow[]
}

/** The story's plan as the story page reviews it while it waits for the person. */
export type StoryPlanReviewView = {
  /** "N of M questions to answer" or "Questions answered"; absent with no questions. */
  questionsLine?: string
  /** The first question left to answer, or the first question when all are answered. */
  questionTarget?: StoryPlanReviewTarget
  counts: StoryPlanReviewCount[]
  /** The story's own features the plan marks or asks about, by id. */
  features: Record<string, StoryPlanReviewFeature>
  newFeatures: StoryPlanReviewNewFeature[]
  overview?: StoryPlanReviewOverview
  /** Questions about the story as a whole, under Overview. */
  storyQuestions: StoryPlanReviewQuestion[]
  /** Every feature the plan leaves as it is: the strip's count. */
  unchanged: number
  /** The unchanged features no question is about: hidden while only what the plan changes shows. */
  hidden: number
  /** What was found already built, under the counts. */
  built: StoryPlanBuiltRow[]
  /** Where the manager's already-built check looked, in a line; absent until it ran. */
  builtChecked?: string
}

/** Where the story's planning stands on its page: the plan waits for the person, or a quiet line. */
export type StoryPlanReviewStage =
  | 'waiting'
  | 'planning'
  | 'revising'
  | 'approved'
  | 'rejected'
  | 'stopped'

/** One of the strip's decision buttons, in the strip's order. */
export type StoryPlanReviewButton = StoryPlanDecision & {
  variant: 'ghost' | 'secondary' | 'primary'
}

/** The run a story's plan is reviewed for. */
/** The note for the planner as it is kept while the person writes, for one story alone. */
export type StoryPlanNote = {
  words: string
  story?: string | undefined
  /** The stop it was written at. */
  stop?: string | undefined
  /** The person closed it themselves. */
  putAway?: boolean
}

export type StoryPlanReviewRun = Pick<
  ProcessRun,
  'id' | 'projectId' | 'storyId' | 'status' | 'park' | 'ledger' | 'updatedAt'
>

/** A jump on the page: the target outlined, keyed so a second jump to it scrolls again. */
export type StoryPlanReviewFlash = { target: StoryPlanReviewTarget; key: number }

/** A story's plan review on its page: the view, what the person has opened, and the gate's answers. */
export type StoryPlanReview = {
  runId: string | undefined
  /** Absent while the story has no planning run. */
  stage: StoryPlanReviewStage | undefined
  /** The plan waits for the person: the strip, marks and questions show; the header holds its pill and readiness. */
  waiting: boolean
  view: StoryPlanReviewView | undefined
  title: string
  /** The quiet line once the plan is not waiting. */
  line?: string
  buttons: StoryPlanReviewButton[]
  decide: (choice: StoryPlanDecision['choice'], note?: string) => void
  noteOpen: boolean
  setNoteOpen: (open: boolean) => void
  /** The note for the planner as typed so far: kept when a decision is refused, cleared once one goes through. */
  note: string
  setNote: (note: string) => void
  /** The plan the person decides on now: what was asked about an earlier one is closed. */
  stop?: string
  /** The note was written for an earlier plan and never sent: shown, and what the next one starts with. */
  noteUnsent?: true
  only: boolean
  setOnly: (only: boolean) => void
  isOpen: (featureId: string) => boolean
  toggleOpen: (featureId: string) => void
  overviewOpen: boolean
  toggleOverview: () => void
  isOwnOpen: (questionId: string) => boolean
  setOwnOpen: (questionId: string, open: boolean) => void
  flash: StoryPlanReviewFlash | undefined
  jump: (target: StoryPlanReviewTarget) => void
  answer: (questionId: string, answer: string) => void
  /** Keep a feature found already built, to build it as planned, or drop it again: shown at once. */
  keepBuilt: (featureId: string, keep: boolean) => void
  /** Whether a story feature shows in its list, given whether it passes the list's own filters. */
  shows: (featureId: string, passes: boolean) => boolean
  /** On the Features header while unchanged features are hidden. */
  hiddenLine?: string
  error: string | null
}

/** Where a story's feature list scrolls on a plan jump, fed where each new feature's row lays out. */
export type StoryPlanListReveal = {
  /** The row a jump lands on, or the point in the new features below the rows. */
  reveal: ListReveal | undefined
  /** A new feature's row laid out this far down the new features. */
  newFeatureAt: (featureId: string, y: number) => void
}
