import type { CheckMethodState } from './checkMethodTypes'
import type { EvidenceTile } from './reviewEvidenceViewTypes'
import type { ReviewTone } from './runReviewTypes'

/** How one page stands: loaded clean, failed to, or never loaded by the host. */
export type TryItPageState = 'loaded' | 'failed' | 'unchecked'

/** One page to try, as the Try it tab lists it. */
export type TryItPageView = {
  /** Its evidence id — what a link to it is minted for. */
  id: string
  label: string
  /** What it shows, when the run said; absent when it only repeats the label. */
  subject: string | undefined
  state: TryItPageState
  /** "Loaded without errors", "Did not load: …", "Not checked". */
  checkLine: string
  tone: ReviewTone
  tile: EvidenceTile
}

/** Every page a run filed to try, newest first, and how its chip reads. */
export type TryItView = {
  pages: TryItPageView[]
  /** The tab chip: failed when any page did not load clean, unchecked when any was not checked. */
  state: CheckMethodState
}
