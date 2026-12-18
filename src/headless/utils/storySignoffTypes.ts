import type { AccessRecord, Feature, ProcessRun } from 'thefactory-tools/types'

import type {
  CliRun,
  ProjectChecksListing,
  ReviewEvidenceRef,
  RunVerification,
} from '../api/generated'
import type { ProofPlanMarkRow } from './proofPlanViewTypes'
import type {
  CheckMethodRow,
  CheckMethodState,
  ReviewTabId,
  SignoffVerdict,
} from './checkMethodTypes'
import type { CliRunCostSource } from './costDetailsTypes'
import type { DeveloperChecksNote } from './processChecksViewTypes'
import type { SignoffCarriedView } from './processSignoffCarriedViewTypes'
import type { VerifyReviewStatus } from './processView'
import type { EvidenceTile, ScreenPair } from './reviewEvidenceViewTypes'
import type { RunModel } from './runModel'
import type { RunReviewFacts } from './runReviewTypes'
import type { SignoffWork } from './signoffWorkTypes'
import type {
  EvidenceLoadState,
  FeatureVerifySectionProps,
  VerifyAttempt,
  VerifyAttemptStanding,
  VerifyReviewerVerdict,
  VerifyVerdictNote,
} from './verifyProofTypes'
import type { TryItView } from './tryItViewTypes'

/** A story's feature, reduced to what the sign-off needs from it. */
/** A story's feature as the sign-off reads it; `followUp` marks one a review filed, left out of what was asked. */
export type StoryFeatureRef = { id: string; title: string; followUp?: Feature['followUp'] }

/**
 * The run fields the story sign-off reads.
 *
 * A `Pick` rather than the whole `CliRun` so a test fixture is a handful of
 * fields, and so the pure builder cannot reach for anything the two list
 * endpoints do not already return.
 */
export type StorySignoffRun = Pick<
  CliRun,
  | 'id'
  | 'processRunId'
  | 'createdAt'
  | 'verification'
  | 'verdict'
  | 'diffReview'
  | 'review'
  | 'durationMs'
  | 'cli'
  | 'modelId'
  | 'effort'
> &
  CliRunCostSource

/**
 * The process-run fields that carry the feature↔run attribution, the role of
 * each run, and the pipeline's own time and cost.
 *
 * `ledger` links a run id to the step it ran; `plan` says what ROLE that step
 * was (developer, verifier) and which step a feature ran as, so the sign-off
 * can show which agents ran each section and read each feature's totals from
 * the same step the pipeline shows.
 */
export type StorySignoffProcessRun = Pick<
  ProcessRun,
  'id' | 'featureId' | 'ledger' | 'plan' | 'startedAt'
> &
  Partial<
    Pick<
      ProcessRun,
      | 'parentRunId'
      | 'parentStepId'
      | 'totals'
      | 'input'
      | 'status'
      | 'accessRecords'
      | 'workBranch'
    >
  >

export type BuildStorySignoffInput = {
  /** The story's features, in declaration order. */
  features: readonly StoryFeatureRef[]
  /** Every process run for the story (root + per-feature children), every relaunch included. */
  processRuns: readonly StorySignoffProcessRun[]
  /**
   * The story run being signed off. Each feature is read from its run under
   * this one — a relaunch's run, not the attempts of every run before it — and
   * the Overall from this run's own steps. Absent, the newest root stands in.
   */
  storyRunId?: string
  /** Every CLI run for the story. */
  cliRuns: readonly StorySignoffRun[]
  /** All filed evidence for the story, attributed per feature by `featureId`. */
  evidence: readonly ReviewEvidenceRef[]
  /**
   * Why the STORY is not finished, when it is not — folds into the aggregate
   * headline exactly as it does for a single run, so "proven" can never sit above
   * a list of unfinished features.
   */
  storyIncomplete?: string
  /**
   * What a scan of the project found. Known, every section's command chips
   * read detected-but-not-run as available, undetected as not set up, and
   * drop a type check the build already does.
   */
  projectChecks?: ProjectChecksListing
  /** Epoch ms now — what an available check's last run is told as "3 minutes ago" against. */
  now?: number
}

/**
 * The process runs a sign-off reads: the story run being signed off, and the
 * latest run of each feature. Every other run of the story is history.
 */
export type SignoffScope = {
  storyRun: StorySignoffProcessRun | undefined
  /** Each feature's latest run, by feature id. */
  featureRuns: Map<string, StorySignoffProcessRun>
  /** The story run's fix passes, in the order its ledger ran them. */
  fixPasses: FixPass[]
  /** The ids of the story run, every feature's latest run and every fix pass. */
  processRunIds: Set<string>
}

/**
 * One pass of the story's fix: the nested process run a send-back launched, and
 * the story run's ledger entry that launched it.
 */
export type FixPass = {
  run: StorySignoffProcessRun
  /** Its place among the story run's fix passes, from 1. */
  pass: number
  /** The fix step's name in the story's plan. */
  stepName: string
  /** What sent the work back to it, when the ledger says. */
  sentBy: FixSentBy | undefined
  /** What the person wrote when they requested changes at sign-off. */
  note: string | undefined
  /** When the story run started it. */
  startedAt: number
  /** The findings it was sent to fix, by title — empty when nothing named them. */
  findings: string[]
}

/** What sends a story's work back to its fix: its code review, or a person at sign-off. */
export type FixSentBy = 'code-review' | 'report' | 'sign-off'

/** An agent that ran a section — its role and the model it ran on. */
export type SignoffAgent = {
  /** The step's agent role: `developer`, `verifier`, … */
  role: string
  model: RunModel
}

/** One feature's contribution to the story sign-off. */
export type FeatureSignoff = SectionSignoff & {
  featureId: string
  title: string
  /** When its run in scope started — absent when no process run ran it. */
  startedAt?: number
  /** Its run's proof plan, kind by kind, met or not — absent for a run launched without one. */
  proofPlan?: ProofPlanMarkRow[]
}

/**
 * One pass of the story's fix, checked like a feature: a fixer changed the code,
 * then it was reviewed, verified and written up in a process run of its own.
 */
export type FixSignoff = SectionSignoff & {
  /** The fix pass's own process run. */
  processRunId: string
  /** The key its filings are routed under in {@link signoffSections}. */
  sectionId: string
  /** Its place among the story's fix passes, from 1. */
  pass: number
  /** "Fix · pass 2". */
  label: string
  /** What sent the work back to it, in words. */
  title: string
  sentBy: FixSentBy | undefined
  /** What the person wrote when they sent it back from sign-off. */
  note: string | undefined
  /** The findings it was sent to fix, by title — empty when nothing named them. */
  findings: string[]
  /** When the story run started it. */
  startedAt: number
  /** The runs its ledger launched — whose filings are its own. */
  runIds: string[]
  /** The proof its request required, each kind marked — absent when it required none. */
  proofPlan?: ProofPlanMarkRow[]
  /** Why the person's request is not met, when the fix found it unmet. */
  unmetRequest?: string
}

/** What a feature section and a fix pass section both show. */
export type SectionSignoff = {
  /** The run whose verification/verdict this section reflects, if one landed. */
  runId: string | undefined
  /** True when a verification record exists for the chosen run, or its checks step recorded results. */
  verified: boolean
  /**
   * The chosen run's verification record with its process run's newest checks
   * step read over it (`withProcessChecks`) — for the chips and the Tests/Build panes.
   */
  verification: RunVerification | undefined
  /** The "what was checked" chips for this feature. */
  rows: CheckMethodRow[]
  /**
   * This feature's own headline verdict — the verify gate's outcome on its
   * accepted attempt when one ran, else what its checks came to.
   */
  verdict: SignoffVerdict
  /** The line beside the feature's title, in the same terms as its verdict. */
  statusLine: VerifyReviewStatus
  /**
   * Where the accepted verify attempt stands; absent when no verify attempt ran.
   * `accepted` too when a person carried the feature on past a code review that
   * turned it back.
   */
  standing: VerifyAttemptStanding | undefined
  /**
   * Who accepted the section — over its verify gate or past its code review —
   * as a line names them: "you", "the manager". Absent unless it was accepted.
   */
  acceptedBy?: string
  /** This feature's time and cost: its latest run's totals alone. */
  facts: RunReviewFacts
  /** Which agent/model produced this feature's run. */
  runModel: RunModel | undefined
  /** The agents that ran this feature — developer + verifier, newest per role. */
  agents: SignoffAgent[]
  /**
   * The checks its developer ran before handing over, as the host recorded
   * them — or that a code-changing agent ran none. Absent when no such agent ran it.
   */
  developerChecks: DeveloperChecksNote | undefined
  /**
   * The verify attempt the feature's latest run was accepted on — its ledger
   * entry carries the gate's proof. Absent when that run has not verified.
   */
  verify: VerifyAttempt | undefined
  /**
   * The section's own code review as its run's ledger keeps it. Absent when its
   * run has no code review step, and what was filed decides instead.
   */
  codeReview: SectionCodeReview | undefined
}

/**
 * A section's code review, read from its latest attempt on the section's run:
 * the driver copies the verdict onto the ledger while the finding can still be
 * vouched for, so a restart that strips the filing's verdict never loses it.
 */
export type SectionCodeReview = {
  /** How the latest attempt came out; absent until the run reaches its code review. */
  line: StoryStepLine | undefined
  /** The verdict it reached; absent while it runs, or when it reached none. */
  verdict: VerifyReviewerVerdict | undefined
  /** Someone carried the feature on past a review that turned it back. */
  accepted: boolean
  /** Who carried it on past the review — "you", "the manager" — when someone did. */
  acceptedBy?: string
}

/**
 * The story-wide section shown FIRST — the whole-codebase checks (the full test
 * suite, UI tests, typecheck, build, lint/format, the diff) aggregated across
 * every feature, plus the end-to-end walkthrough. The per-feature sections carry
 * what proves each change; this carries what proves the story as a whole.
 */
export type OverallSignoff = {
  /** Story-wide capability chips (tests/uitests/types/lint/format/build/diff/walkthrough). */
  rows: CheckMethodRow[]
  /** The merged verification behind the Tests/Build panes. */
  verification: RunVerification | undefined
  /** What the story-wide checks came to — failed, all green, or nothing checked. */
  statusLine: VerifyReviewStatus
  /**
   * The one-glance summary: how each of the story run's own steps that ran (the
   * walkthrough, the code review, the final report) came out, in plan order.
   */
  steps: StoryStepLine[]
  /**
   * The story run's code review verdict as its ledger kept it — what the Code
   * review tab's badge says, since a restart strips the filing's own verdict.
   */
  codeReview: VerifyReviewerVerdict | undefined
  /** The verifier(s)/capture agent(s) that produced the story-wide checks. */
  agents: SignoffAgent[]
  /** Time and cost of the story run's own steps (the walkthrough capture, etc.). */
  facts: RunReviewFacts
}

/** One of the story run's own steps — what the Overall's summary says a line of. */
export type StoryStepKey = 'walkthrough' | 'code-review' | 'report'

/** A summary line's tone — a report is an account, not a check, so a written one is neutral. */
export type StoryStepTone = VerifyVerdictNote['tone'] | 'neutral'

/**
 * How one of the story run's own steps came out, read from the run's ledger —
 * which only the backend's driver writes and a restart never unvouches, unlike
 * the findings the steps filed.
 */
export type StoryStepLine = {
  key: StoryStepKey
  /** The step's name in the plan. */
  name: string
  /** Where it stands, in a word or two: "Recorded", "Changes requested", "Written". */
  word: string
  /** Its one line: why it was skipped, the code review's reason, the report's verdict. */
  line: string | undefined
  tone: StoryStepTone
  /** What it makes its chip — a code review that turned the change back fails it. */
  check: CheckMethodState
}

/** How many features landed in each verdict — the one-glance pass/fail summary. */
export type StoryDigest = {
  total: number
  proven: number
  partly: number
  failed: number
  notRun: number
  /** Features a person accepted over the gate — counted within `partly`. */
  accepted: number
  /** Proven features over those shown, beside the verdict word; absent before any feature ran. */
  tally: SignoffTally | undefined
}

/** The verdict badge's count — `2/2` — and the sentence it abbreviates. */
export type SignoffTally = { label: string; title: string }

/** The verdict's own line under the badge, for an outcome the tally alone does not explain. */
/** The sign-off's headline; `detail` only when it says something the ⚠ notice does not. */
export type SignoffHeadline = Pick<SignoffVerdict, 'title'> & { detail: string | undefined }

/** The whole story's sign-off: an aggregate verdict, a digest, and the features. */
export type StorySignoff = {
  /** Features that produced a run, in the story's order, follow-ups included. */
  features: FeatureSignoff[]
  /** The story's fix passes, oldest first. */
  fixes: FixSignoff[]
  /**
   * The story-wide section, shown first — always there for a story run, and
   * without one whenever any story-wide check ran or a story-wide filing was made.
   */
  overall: OverallSignoff | undefined
  /** The story headline — the worst asked feature's verdict wins; follow-ups a review filed are left out. */
  verdict: SignoffVerdict
  /**
   * The verdict's title and detail, only when the outcome is not a clean
   * all-proven one: "All 2 features proven" beside "Proven · 2/2" says nothing new.
   */
  headline: SignoffHeadline | undefined
  digest: StoryDigest
  /** Story-total time and cost — each feature's latest run and the story run's own steps. */
  facts: RunReviewFacts
  /**
   * The runs whose filings the sign-off shows — each feature's latest run and
   * the story run's own. Undefined when no process run scopes the story, so
   * everything filed for it shows.
   */
  evidenceRunIds: ReadonlySet<string> | undefined
  /** The base of each reviewed run, never inferred from a capture. */
  evidenceBaseShas?: ReadonlyMap<string, string>
  /**
   * The time and spend behind those runs, step by step and role by role — what
   * the report's Time and Cost tiles break down. Undefined when no process run
   * carries totals.
   */
  work: SignoffWork | undefined
  /** The changed files a code review was told lie outside the features' scope, sorted. Absent when none do. */
  outsideScope?: string[]
  /**
   * Cross-project access and automatic actions on this story run and the runs
   * it launched, oldest first. Absent when none were recorded.
   */
  accessRecords?: AccessRecord[]
  /** The points carried past a proving step onto the sign-off, and the targets left out of its proof. */
  carried?: SignoffCarriedView
}

/** Where one of the sources a sign-off is computed from stands. */
export type SignoffSourceState = EvidenceLoadState

/** The sources a sign-off is computed from: the story's runs, its feature list and its filings. */
export type SignoffSources = {
  runs: SignoffSourceState
  stories: SignoffSourceState
  evidence: SignoffSourceState
  /**
   * The project's checks scan. Waited for, so a chip never flips from "not set
   * up" to "available" under a drawn verdict — but never fatal: without a scan
   * the chips read as they always have.
   */
  checks?: SignoffSourceState
}

/** A `process:run-update` as a sign-off reads it: the whole record, or that the run was deleted. */
export type StorySignoffRunUpdate = {
  runId?: string
  run?: ProcessRun
  deleted?: boolean
}

/** Whether a sign-off can be shown yet — never while any of what it is computed from is still loading. */
export type SignoffLoadStatus = 'loading' | 'failed' | 'ready'

/**
 * What one sign-off section shows of the filings in scope, each routed by who
 * filed it — the story-wide Overall under `''`, a feature under its id, a fix
 * pass under its `sectionId`.
 */
export type SignoffSection = {
  pairs: ScreenPair[]
  recordings: EvidenceTile[]
  /**
   * The Report tab: the section's own report step's account first — the story's
   * final report, or the feature's report — then the verifier's newest.
   */
  reports: EvidenceTile[]
  /** The Code review tab: the newest code review filed for the section, alone. */
  codeReviews: EvidenceTile[]
  /** A tester's run-through: the record it ended with and every issue it flagged. */
  runThrough: EvidenceTile[]
  /** The pages filed for the person to try, current ones only. */
  tryIt: EvidenceTile[]
  /**
   * A feature's code review verdict, in the reviewer-verdict style. Empty on the
   * Overall, whose code review is said among its step notes.
   */
  notes: VerifyVerdictNote[]
  /** The tab the section opens on — the Report tab, when it holds the story's final report. */
  leadTab: ReviewTabId | undefined
  /**
   * Filings a fresh retry replaced. Shown after the current ones, collapsed
   * and labelled — never as a second current set. A carry-on retry leaves
   * this empty.
   */
  superseded: EvidenceTile[]
}

/**
 * What a sign-off section is handed: what it filed, and — for a feature with a
 * verify attempt — that attempt's proof, its notes and which attempt it is.
 */
export type SignoffSectionProps = Pick<
  SignoffSection,
  'pairs' | 'recordings' | 'reports' | 'codeReviews' | 'notes' | 'superseded'
> &
  Partial<
    Pick<FeatureVerifySectionProps, 'uncountedRecordings' | 'emptyLabel' | 'proof' | 'attemptLabel'>
  > & {
    leadTab?: ReviewTabId
    /** The pages the section filed to try; absent when it filed none. */
    tryIt?: TryItView
  }
