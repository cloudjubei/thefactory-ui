import type { StoryPlanFeatureMark } from 'thefactory-tools/types'

import type { StoryPlanDecision } from './storyPlanGateTypes'
import type {
  StoryPlanReviewButton,
  StoryPlanReviewStage,
  StoryPlanReviewTone,
} from './storyPlanReviewTypes'

export const STORY_PLAN_REVIEW_COPY = {
  title: 'Review the plan',
  questionsAnswered: 'Questions answered',
  openRun: 'Open the planning run ›',
  only: 'Only what the plan changes',
  showChanges: 'Show what changes',
  hideChanges: 'Hide',
  asks: 'The planner asks',
  answered: 'Answered',
  recommended: 'Recommended',
  ownWords: 'Answer in your own words…',
  ownPlaceholder: 'Your answer',
  ownSend: 'Answer',
  ownCancel: 'Cancel',
  notePrompt: 'What should the plan change?',
  noteSend: 'Send to the planner',
  written: 'written',
  changed: 'changed',
  story: 'Story',
  newStatus: 'New',
} as const

/** The strip's questions line while some are left to answer. */
export const STORY_PLAN_REVIEW_QUESTIONS_LINE = (open: number, total: number): string =>
  `${open} of ${total} ${total === 1 ? 'question' : 'questions'} to answer`

/** The Features header's note while the unchanged features are hidden. */
export const STORY_PLAN_REVIEW_HIDDEN_LINE = (count: number): string =>
  `${count} unchanged ${count === 1 ? 'feature' : 'features'} hidden · show all`

export const STORY_PLAN_REVIEW_COUNT_LABELS = {
  built: (n: number) => `${n} already built`,
  new: (n: number) => `${n} new ${n === 1 ? 'feature' : 'features'}`,
  changed: (n: number) => `${n} changed`,
  dropped: (n: number) => `${n} dropped`,
  unchanged: (n: number) => `${n} unchanged`,
} as const

/** The mark beside a feature's title while the plan waits; none on one it leaves as it is. */
export const STORY_PLAN_REVIEW_MARK_LABELS: Record<StoryPlanFeatureMark, string> = {
  new: 'New feature',
  changed: 'Changed',
  dropped: 'Dropped',
  unchanged: '',
}

/** The colour of each mark and its count, on every client. */
export const STORY_PLAN_REVIEW_TONES: Record<StoryPlanFeatureMark | 'spec', StoryPlanReviewTone> = {
  new: 'review',
  spec: 'review',
  changed: 'on_hold',
  dropped: 'stuck',
  unchanged: 'muted',
}

/** The strip's title, and its quiet line once the plan is not waiting for the person. */
export const STORY_PLAN_REVIEW_STAGES: Record<
  StoryPlanReviewStage,
  { title: string; line?: string }
> = {
  waiting: { title: 'Review the plan' },
  planning: { title: 'Planning', line: 'A planner is drafting the story’s plan.' },
  revising: {
    title: 'Replanning',
    line: 'Sent back to the planner with your note; a new plan comes here.',
  },
  approved: {
    title: 'Plan approved',
    line: 'Approved: the features are written and the work run starts.',
  },
  rejected: { title: 'Plan rejected', line: 'Rejected: the story stays as it was.' },
  stopped: { title: 'Planning stopped', line: 'The story stays as it was.' },
}

/** The strip's decision buttons: their order, words and weight. */
export const STORY_PLAN_REVIEW_BUTTONS: readonly {
  choice: StoryPlanDecision['choice']
  label: string
  variant: StoryPlanReviewButton['variant']
}[] = [
  { choice: 'reject', label: 'Reject', variant: 'ghost' },
  { choice: 'request-changes', label: 'Request changes', variant: 'secondary' },
  { choice: 'approve', label: 'Approve plan', variant: 'primary' },
]

/** How long a jumped-to item stays outlined. */
export const STORY_PLAN_REVIEW_FLASH_MS = 2400

/** The page's attribute naming what a jump can land on. */
export const STORY_PLAN_REVIEW_TARGET_ATTR = 'data-story-plan-target'

/** Where the Overview's jump lands. */
export const STORY_PLAN_OVERVIEW_TARGET = 'overview'

/** The colour of the already-built count: it asks for a look before anything is built again. */
export const STORY_PLAN_REVIEW_BUILT_TONE: StoryPlanReviewTone = 'on_hold'
