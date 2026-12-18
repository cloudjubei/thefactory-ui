import type { ProcessStepKind } from 'thefactory-tools/types'

import type { ReviewEvidenceVerdict } from '../api/generated'
import type { CheckMethodId, ReviewTabId } from './checkMethodTypes'
import type { ProcessStatusTone, VerifyReviewStatus } from './processView'
import type { ReportAuthor } from './reviewEvidenceViewTypes'
import type { FixSentBy, SignoffSection, SignoffSources, StoryStepKey } from './storySignoffTypes'
import type { VerifyVerdictNote } from './verifyProofTypes'

/**
 * The Overall section's line. Nothing checked is its own line rather than "All
 * green": a story whose project declares no checks has nothing that failed, and
 * calling that green read as a pass nobody ran.
 */
export const OVERALL_STATUS: Record<'failed' | 'green' | 'unchecked', VerifyReviewStatus> = {
  failed: { tone: 'stuck', label: 'Checks failed' },
  green: { tone: 'done', label: 'All green' },
  unchecked: { tone: 'review', label: 'Not checked' },
}

/**
 * The story run's own steps the Overall sums up, by the kind of step each is:
 * the walkthrough, the code review and the final report. Each can end without
 * filing anything — a skipped walkthrough, a report that errored — and a restart
 * unvouches what they did file, so their ledger entries are what is read.
 */
export const STORY_STEP_KINDS: Record<StoryStepKey, ProcessStepKind> = {
  walkthrough: 'capture',
  'code-review': 'judge',
  report: 'report',
}

/** The chip each of the story run's own steps decides. */
export const STORY_STEP_METHODS: Record<StoryStepKey, CheckMethodId> = {
  walkthrough: 'walkthrough',
  'code-review': 'diff',
  report: 'report',
}

/** The tab each of the story run's own steps' chip opens. */
export const STORY_STEP_TABS: Record<StoryStepKey, ReviewTabId> = {
  walkthrough: 'walkthrough',
  'code-review': 'code-review',
  report: 'report',
}

/** How a story step stands, in the words its summary line says it. */
export const STORY_STEP_WORDS = {
  running: 'Running',
  recorded: 'Recorded',
  failed: 'Failed',
  written: 'Written',
  notWritten: 'Not written',
  noVerdict: 'No verdict',
} as const

/** A step the story run's plan holds that has not run yet — its chip's line. */
export const STORY_STEP_NOT_RUN = 'Has not run yet.'

/**
 * How the backend's driver summed up a code review before it kept the verdict
 * on the ledger entry: `Code review: <words>`, then ` — <reason>` when it gave one.
 */
export const CODE_REVIEW_SUMMARY =
  /^Code review: (approved|changes requested|rejected)(?: — ([\s\S]+))?$/

/** The verdict each of the driver's summary words stands for. */
export const CODE_REVIEW_SUMMARY_VERDICTS: Record<string, ReviewEvidenceVerdict> = {
  approved: 'approved',
  'changes requested': 'changes-requested',
  rejected: 'rejected',
}

/** The role a code review step's run is named by among a section's agents. */
export const CODE_REVIEWER_ROLE = 'code reviewer'

/** The role that ran a story's fix — its fix passes' own, never the Overall's. */
export const FIXER_ROLE = 'fixer'

/** What a fix pass's section is keyed under, before its process run's id. */
export const FIX_SECTION_PREFIX = 'fix:'

/** A fix pass's section title: what sent the work back to it. */
export const FIX_SENT_BY_TITLE: Record<FixSentBy, string> = {
  'code-review': 'Sent back by the code review',
  report: 'Sent back by the final report',
  'sign-off': 'Requested by you at sign-off',
}

/** The note a fix pass's section names its unmet request under. */
export const FIX_REQUEST_UNMET_LABEL = 'Your request is not met'

/** The story headline when its newest fix pass found the person's request unmet. */
export const FIX_REQUEST_UNMET_TITLE = (label: string): string =>
  `${label}: your request is not met`

/** A fix pass's title when it was sent findings to fix: what it fixed, by title. */
export const FIX_FIXED_TITLE = (findings: readonly string[]): string =>
  `Fixed: ${findings.join('; ')}`

/** A fix pass's title when its story run's ledger does not say what sent it. */
export const FIX_SENT_BY_UNKNOWN = 'Sent back to be fixed'

/** What a fix pass's section says when nothing was filed for it. */
export const FIX_EMPTY_LABEL = 'No screens, walkthroughs or reports were filed for this fix.'

/** The note a fix pass's section leads with when a person wrote what to fix. */
export const FIX_NOTE_LABEL = 'Your note'

/** A feature's verdict detail when its code review turned the change back without saying why. */
export const FEATURE_REVIEW_TURNED_BACK = 'The feature’s code review turned the change back.'

/** A feature's verdict title when someone carried it on past its code review — " — accepted by the manager". */
export const FEATURE_REVIEW_ACCEPTED_SUFFIX = (who: string): string => ` — accepted by ${who}`

/** The story headline's detail when its code review turned the change back without saying why. */
export const STORY_REVIEW_TURNED_BACK = 'The story’s code review turned the change back.'

/** The story headline when only the story's own steps concluded anything. */
export const STORY_WIDE_ONLY_TITLE = 'No feature has been verified'

/**
 * A story step's outcome tone, in the three tones a sign-off note takes: only a
 * pass is done and only a failure or error is stuck — a skipped walkthrough is
 * best-effort by design, never a failure of the story.
 */
export const STORY_STEP_NOTE_TONE: Record<ProcessStatusTone, VerifyVerdictNote['tone']> = {
  done: 'done',
  stuck: 'stuck',
  running: 'review',
  working: 'review',
  blocked: 'review',
  queued: 'review',
  on_hold: 'review',
  review: 'review',
  empty: 'review',
}

export const SIGNOFF_LOADING = 'Loading the sign-off…'
export const SIGNOFF_LOAD_FAILED = 'Couldn’t load the sign-off'

/** What each source of a sign-off is called while it is still being read, in reading order. */
export const SIGNOFF_SOURCE_WORDS: readonly (readonly [keyof SignoffSources, string])[] = [
  ['stories', 'story'],
  ['runs', 'runs'],
  ['evidence', 'proof'],
  ['checks', 'checks'],
]

/**
 * The reports a section's own report step files — the story's, or the feature's: the account it
 * writes, or the documents it shows when the step shows the run's documents instead.
 */
export const SECTION_STEP_REPORTS: Record<'story' | 'feature', readonly ReportAuthor[]> = {
  story: ['final-report', 'document-report'],
  feature: ['feature-report', 'document-report'],
}

/** A section nothing in scope was filed for. */
export const EMPTY_SIGNOFF_SECTION: SignoffSection = {
  pairs: [],
  recordings: [],
  reports: [],
  codeReviews: [],
  runThrough: [],
  tryIt: [],
  notes: [],
  leadTab: undefined,
  superseded: [],
}
