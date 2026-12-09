import type {
  ProcessIntegrationDecision,
  ProcessWorkBranchLandingCheck,
} from 'thefactory-tools/types'

/** What the server read for finishing an ended run as already landed (`GET …/landing-check`). */
export interface ProcessRunLandingPreview {
  check: ProcessWorkBranchLandingCheck
  offered: boolean
  features: Array<{ id: string; title: string; status: string; after: string }>
}

/** "Finish as already landed" on an approved run whose work did not land, as the run page offers it. */
export interface ProcessAlreadyLandedOffer {
  /** "Nothing to merge — this work was already on <base> (since <commit>)."; "Done — nothing changed in the repo." for a branch that committed nothing. */
  text: string
  /** The commit the base has held the work since, in full; none where the branch committed nothing. */
  sha?: string
  /** The features of its story the run worked, as dependencies, and whether finishing makes each done. */
  features: Array<{ dependency: string; title: string; becomesDone: boolean }>
  label: string
  detail: string
}

/** Finishing a run at a stop as already merged, as its stop offers it. */
export interface ProcessAlreadyMergedAction {
  offer: ProcessAlreadyLandedOffer
  busy: boolean
  /** Why the last try was refused. */
  error: string | null
  onSettle: () => void
}

/** A sign-off whose work branch adds nothing its base does not already hold. */
export interface ProcessAlreadyOnBaseSignOff {
  /** What the decision card says up front. */
  notice: string
  /** "Approve — already on <base>". */
  approveLabel: string
  /** What Approve sends: the first way offered — nothing is merged, so nothing more is asked. */
  decision: ProcessIntegrationDecision
}

/** A sign-off whose work branch changed nothing. */
export interface ProcessNothingToMergeSignOff {
  /** What the decision card says up front. */
  notice: string
  /** The answer's name: Accept report. */
  approveLabel: string
  /** What accepting does. */
  approveDoes: string
  /**
   * What accepting sends where an approval must carry a way: the first offered —
   * nothing is merged, so nothing more is asked. Absent: it sends no way at all.
   */
  decision?: ProcessIntegrationDecision
}

/** What a person names the work as merged by: the pull request that brought it in, or the commit on the base. */
export type ProcessNamedLanding = { pullRequestUrl: string } | { commit: string }

/** "Finish as merged" by a pull request link or a commit, as the run page offers it. */
export interface ProcessNamedLandingAction {
  busy: boolean
  /** Why the last try was refused. */
  error: string | null
  /** Finish the run as merged by what was named; resolves `false` when refused. */
  onSettle: (named: ProcessNamedLanding) => Promise<boolean>
}
