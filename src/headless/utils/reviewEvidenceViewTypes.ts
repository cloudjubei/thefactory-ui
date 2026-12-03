import type { ReviewEvidenceRef } from '../api/generated'
import type { VerifyReviewerVerdict } from './verifyProofTypes'

/**
 * The reviewer's conclusion as a listing lets it be read. `concluded` is the
 * newest verdict filed. `none` is a reviewer who concluded nothing — or whose
 * newest filing lost whatever was filed with it, so no older verdict can stand.
 */
export type ReviewerVerdictReading =
  | { state: 'concluded'; verdict: VerifyReviewerVerdict }
  | { state: 'none' }

/**
 * Who wrote a filed report, read from the approach it was filed under — what
 * routes it to the tab it belongs to. A step that writes its own report files
 * it under its own approach; `verifier` is every other report, the verifier's
 * account included, as every report was read before those steps existed.
 */
export type ReportAuthor =
  | 'verifier'
  | 'code-review'
  | 'final-report'
  | 'feature-report'
  /** The developer's own account of the checks it ran before handing over. */
  | 'developer-checks'
  /** A report step that shows the documents the run wrote, as they are. */
  | 'document-report'

/** One evidence item ready to render, with its bytes resolved when it is an image. */
export type EvidenceTile = {
  ref: ReviewEvidenceRef
  /** Data URI for an image, once loaded. Absent for non-images and while loading. */
  dataUri?: string
  /** Text of a note/report, once loaded. Absent for non-notes and while loading. */
  text?: string
  /** Human caption — the label, falling back to the phase or the kind. */
  caption: string
}

/** A before/after pair of the same subject, or a single item with no counterpart. */
export type EvidenceGroup = {
  /** What the comparison is OF, or the item's id when it stands alone. */
  key: string
  title: string
  /** Why a proposed pair is shown as singles. */
  note?: string
  /** An older head build in the same platform/variant and subject. */
  earlier?: boolean
  before?: EvidenceTile
  after?: EvidenceTile
  /** Items that are not part of a before/after pair. */
  singles: EvidenceTile[]
}

/** One image, captioned, ready for the full-screen zoom viewer. */
export type EvidenceViewerImage = {
  id: string
  /** Caption shown under the image, phase-prefixed for a pair. */
  caption: string
  dataUri: string
}

/** Filed pixel results classify two-sided pairs; `pair` has no result yet. */
export type ScreenPairClass =
  | 'pair'
  | 'changed'
  | 'unchanged'
  | 'unavailable'
  | 'new'
  | 'removed'
  | 'single'

/** One tile in the Screens strip: a comparison, or a lone capture. */
export type ScreenPair = {
  key: string
  /** Walkthrough position, 1-based. Fixed at capture order — a filter never renumbers it. */
  index: number
  title: string
  class: ScreenPairClass
  /** An older build attempt, folded away from current proof. */
  earlier?: boolean
  before?: EvidenceTile
  after?: EvidenceTile
  /**
   * A motion clip of this screen: a recording filed under the same subject, with
   * no phase, so it is not itself a before/after. Absent when the screen has none.
   */
  recording?: EvidenceTile
  /** What the verify gate made of this pair, said in place of the class's generic line. */
  note?: string
  /**
   * The commits the gate required the before and after to be built from. An
   * expectation only — a capture's caption comes from its own build record.
   */
  expectedBaseSha?: string
  expectedHeadSha?: string
  /** The gate counted this pair as showing the change. */
  counted?: boolean
}

/** A time window over filings — one review attempt's, typically. */
export type EvidenceWindow = { since: number; until?: number }
