import type { ReviewEvidenceRanOn, ReviewEvidenceTestRun } from 'thefactory-tools/types'

/**
 * Where a person adds a file at a sign-off: a run's own, or a group's on one
 * leg's run — with no leg, the one whose run carries what the file proves.
 */
export type SignOffFileTarget =
  | { kind: 'run'; runId: string }
  | { kind: 'group'; groupRunId: string; legId?: string }

/** A file a person added at a sign-off, as the backend answers it. */
export interface SignOffFile {
  evidenceId: string
  /** The store it is in: its project's, or its group's. */
  projectId: string
  name: string
  kind: string
  mediaType: string
  /** Where its bytes are downloaded, relative to `/api/v1`. */
  downloadPath: string
  /** The feature it proves. */
  featureId?: string
  /** The "Needs you" item it proves. */
  needsYouItemId?: string
  testRun?: ReviewEvidenceTestRun
  /** `'host'`: produced on the person's own machine. */
  ranOn?: ReviewEvidenceRanOn
}

/** What a file a person adds proves: the feature or "Needs you" item, its label, and the test run it is the log or output of. */
export type SignOffFileProof = {
  featureId?: string
  needsYouItemId?: string
  label?: string
  testRun?: ReviewEvidenceTestRun
}

/** One place a sign-off offers to add a file, with its button's words. */
export interface SignOffFilePlace {
  key: string
  label: string
  target: SignOffFileTarget
  /** The repo it goes to, when the sign-off names one per button. */
  repo?: string
}

/** Adding files at a sign-off, as its control shows it. */
export interface SignOffFilesState {
  /** The file on its way, by name; one at a time. */
  adding: string | null
  /** Why the last one was not added. */
  error: string | null
  /** The files added here so far, newest last. */
  added: SignOffFile[]
}
