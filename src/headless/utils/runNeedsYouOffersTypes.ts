import type { ReachabilityOffer } from 'thefactory-tools/types'

/**
 * A choice of placement on its way, or refused: shown on its card until the
 * run says the item is settled.
 */
export type NeedsYouOfferChoice =
  | { status: 'adding'; title: string }
  | { status: 'failed'; message: string }

/** One placement a card offers, as the card shows it. */
export type NeedsYouOfferView = {
  /** Its index in the item's offers — what choosing it sends. */
  index: number
  /** The placement in a few words. */
  label: string
  /** The title of the feature it adds. */
  title: string
  /** What choosing it adds to the run, in a line. */
  adds: string
  /** The feature it adds, described. */
  description: string
  /** The first offer: the one recommended. */
  recommended: boolean
}

/** A card's placements laid out pick-up-front: the one in front whole, the others one click away. */
export type NeedsYouOffersView = {
  lead: NeedsYouOfferView
  others: NeedsYouOfferView[]
  /** Why the last choice was refused. */
  error: string | undefined
}

/** What a run's sign-off lets its cards choose a placement with. */
export type RunNeedsYouOfferActions = {
  /** The run whose items' offers are read. */
  runId: string
  /** Choose the item's offer by its index; resolves to why it was refused, or `undefined` once done. */
  onChoose: (itemId: string, offer: number) => Promise<string | undefined>
}

/** A run's "Needs you" placements, and the choices made on them in this view. */
export type RunNeedsYouOffers = {
  /** The placements an item offers, the recommended first; `undefined` when it offers none. */
  offersOf: (itemId: string) => readonly ReachabilityOffer[] | undefined
  /** The choices on their way or refused, by item id. */
  choices: Readonly<Record<string, NeedsYouOfferChoice>>
  /** Choose an item's placement: its card shows it being added at once; a repeat while it is on its way does nothing. */
  choose: (itemId: string, offer: number, title: string) => void
}
