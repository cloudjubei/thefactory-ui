import type { ProcessNeedsYouItem, ReachabilityOffer } from 'thefactory-tools/types'

/** A "Needs you" item as the host lists it: with a placement question's offers, the recommended first. */
export type RunNeedsYouItem = ProcessNeedsYouItem & { offers?: ReachabilityOffer[] }

/** A run's "Needs you" items once read, or why they could not be. */
export type RunNeedsYouItemsResult =
  | { status: 'ready'; items: RunNeedsYouItem[] }
  | { status: 'failed'; message: string }

/** A run's "Needs you" items as a chip reads them: still loading, read, or failed. */
export type RunNeedsYouItemsState = RunNeedsYouItemsResult | { status: 'loading' }
