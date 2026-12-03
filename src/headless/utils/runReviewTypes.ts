import type {
  CliRunLandFailureReason,
  CliRunVerdict,
  VerificationCheckKind,
  VerificationCheckStatus,
} from '../api/generated'
import type { CheckMethodId } from './checkMethodTypes'
import type { CostSource } from './costDetailsTypes'
import type { ProcessTimeDetailsView } from './processTimeDetailsTypes'
import type { TestCounts } from './testCounts'
import type { CheckTestResults } from './testResultsTypes'

/**
 * Semantic colour role for a run-review surface. Platform-neutral: web maps it
 * to Tailwind token classes, native to `nativePalette` values — the decision of
 * WHICH role applies is made once, here in headless.
 */
export type ReviewTone = 'positive' | 'warning' | 'danger' | 'neutral' | 'absent'

/** One rendered check row under the verification chip. */
export type ReviewCheckRow = {
  id: string
  label: string
  kind: VerificationCheckKind
  status: VerificationCheckStatus
  tone: ReviewTone
  summary: string
  durationLabel: string
  /** Expandable raw output — `undefined` when the check carried none. */
  details: string | undefined
  optional: boolean
  /** The chip it rolls up into — what decides which tab shows it. */
  method: CheckMethodId
  /** The shell command it ran, when it was a command. */
  command: string | undefined
  /** The build variant it ran on, for a per-variant project check. */
  variant: string | undefined
  /** Why that variant — the default, or the flavor source set the change touched. */
  variantReason: string | undefined
  /** The build modules it covered, when the project has several. */
  modules: string[] | undefined
  /** What it could not cover, and why — tests in a directory no module includes. */
  coverageNote: string | undefined
  /** "Ran in the sandbox." or "Ran on the host — why", when the result says. */
  ranInDetail: string | undefined
  /** "Built against thefactory-tools at 1a2b3c4 with uncommitted changes" — the code outside the checkout it ran against. */
  dependencyDetail: string | undefined
  /** How a failure compares with the same check at the change's base — "Already failing at the base 28cf012 …". */
  baselineDetail: string | undefined
  /** How many tests it ran, when it was a test run that said. */
  testCount: TestCounts | undefined
  /** "14 tests", "0 tests ran" — {@link testCount} as a reader is told it. */
  testCountLabel: string | undefined
  /** Its test run as the Tests display reads it — suites, failing tests, counts — when it counted or named any. */
  testResults: CheckTestResults | undefined
  /** Set on a command result recorded before commands and output were kept — it cannot say what ran. */
  legacyNote: string | undefined
}

/** A test layer's lines under its command: its summary (absent when the totals bar says it) and its meta. */
export type TestLayerLines = {
  summary: string | undefined
  meta: string | undefined
}

/** A run's checks split between the sign-off's Tests tab and its Build tab, by the chip each rolls up into. */
export type ReviewCheckGroups = {
  tests: ReviewCheckRow[]
  build: ReviewCheckRow[]
}

/** The decided-review banner shown in place of the action row. */
export type ReviewVerdictSummary = {
  tone: ReviewTone
  label: string
  byLabel: string
  notes: string | undefined
}

/** The "changes were produced but never landed" warning. */
export type ReviewLandFailureSummary = {
  /** `warning` when the changes could not be committed; `neutral` when there was nothing new to commit. */
  tone: ReviewTone
  title: string
  /** The whole line under the title, as shown. */
  message: string
}

/** A merge attempt's user-facing outcome (conflicts / policy block / failure). */
export type ReviewMergeNotice = {
  tone: ReviewTone
  message: string
  /** True when the backend refused to merge on policy rather than failing. */
  blocked: boolean
}

/**
 * Which review affordance the panel renders:
 * - `decided` — a verdict exists; show it, the review is over.
 * - `actions` — the run landed on a review branch and is still open.
 * - `apply`   — no review branch, but a captured diff the user may apply
 *              directly (the no-git path).
 * - `none`    — nothing to offer here; this run's work lands somewhere else.
 */
export type ReviewActionMode = 'decided' | 'actions' | 'apply' | 'none'

export type ReviewActionInput = {
  verdict: CliRunVerdict | undefined
  hasReviewBranch: boolean
  /**
   * True when this run is one FEATURE of a story run. Such a sub-run carries its
   * own captured diff but is never landed: the story's consolidated review is the
   * only place its work should land. Without this it matches the no-git path and
   * offers a direct, ungated "Apply to project" for a fragment of the work —
   * bypassing the review branch, the verdict and every verification check.
   */
  partOfStoryRun?: boolean
  /**
   * Why the run's changes reached no review branch, when they did not. A change
   * already on its base, or one that only touched ignored files, has nothing to
   * apply — offering Apply and Discard there acts on nothing.
   */
  landFailureReason?: CliRunLandFailureReason
}

/** The one line a run whose change its base already holds shows in place of a review. */
export type AlreadyOnBaseView = {
  /** "Already on dev as 0956f8c — nothing left to review". */
  text: string
  /** The commit on the base that holds it, short — absent on an older record. */
  sha?: string
  /** That commit's subject. */
  subject?: string
}

/** Cost + duration labels for the summary head; `undefined` when unrecorded. */
export type RunReviewFacts = {
  /** The charge alone, in dollars — never a token count. */
  costLabel: string | undefined
  durationLabel: string | undefined
  /** The cost behind the label, for its details view. Present whenever `costLabel` is. */
  cost?: CostSource
  /** Where the time behind `durationLabel` went, when the work recorded it. */
  timeDetails?: ProcessTimeDetailsView
}

/** Per-status file tallies for the "what changed" line. */
export type ReviewChangeCounts = {
  added: number
  modified: number
  deleted: number
  total: number
}

/**
 * One way to approve, fully described for a button and its confirm dialog.
 * The three newer actions (`merge-when-green`, `reword`, `merge-as`) sit beside
 * the original three; a project with no git of its own still offers only `merge`.
 */
export type ApproveActionDescriptor = {
  action: 'leave-branch' | 'create-pr' | 'merge' | 'merge-when-green' | 'reword' | 'merge-as'
  /** Button text. */
  label: string
  /** Hover callout — one line on what this does that the label cannot say. */
  hint: string
  /** Confirm-dialog heading. */
  title: string
  /** Exactly what will happen, in order. Shown as the dialog's body. */
  effects: string[]
  /** Confirm-button text. */
  confirmLabel: string
  /** Why the action cannot be offered, when it cannot. */
  disabledReason?: string
  /** Marks the option that changes nothing shared — badged in the menu. */
  safest?: boolean
  /** Carries a "not proven" marker in the menu on any verdict but `proven`. */
  warnUnlessProven?: boolean
  /**
   * The confirm dialog must collect a commit message before this can run.
   * `reword` sends it as the merge's `message`, separate from the optional note.
   */
  needsMessage?: boolean
  /**
   * The confirm dialog must collect a merge shape before this can run.
   * `merge-as` sends it as `mergeAs`.
   */
  needsMergeShape?: boolean
  /**
   * The approve call must name the checked-out branch it merges into.
   * `merge-when-green` sends it as `expectedTargetBranch`.
   */
  needsDestination?: boolean
}

/** One file of a run's diff the user marked as viewed, at the commit it was read at. */
export type ViewedFile = { path: string; headSha: string; at: number }

/** How far the user is through a run's diff — GitHub's "N of M files viewed". */
export type ViewedFilesProgress = {
  viewed: Set<string>
  count: number
  total: number
  /** Every changed file is viewed: the change is read. */
  all: boolean
}
