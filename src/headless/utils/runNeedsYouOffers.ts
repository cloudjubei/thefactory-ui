import type { ReachabilityOffer } from 'thefactory-tools/types'

import type { RunNeedsYouItemsState } from './runNeedsYouItemsTypes'
import type {
  NeedsYouOfferChoice,
  NeedsYouOfferView,
  NeedsYouOffersView,
} from './runNeedsYouOffersTypes'
import type { NeedsYouCard } from './runNeedsYouViewTypes'

/** The placements a run's item offers, once its items are read. Pure. */
export function runNeedsYouItemOffers(
  state: RunNeedsYouItemsState,
  itemId: string,
): readonly ReachabilityOffer[] | undefined {
  if (state.status !== 'ready') return undefined
  const offers = state.items.find((item) => item.id === itemId)?.offers
  return offers && offers.length > 0 ? offers : undefined
}

function offerView(offer: ReachabilityOffer, index: number): NeedsYouOfferView {
  return {
    index,
    label: offer.label,
    title: offer.feature.title,
    adds: `Adds “${offer.feature.title}” to this run`,
    description: offer.feature.description,
    recommended: index === 0,
  }
}

/**
 * An item's placements laid out with `selected` in front — the recommended
 * first until another is put there — and the rest in their order; with why the
 * last choice was refused. `undefined` when the item offers none. Pure.
 */
export function runNeedsYouOffersView(
  offers: readonly ReachabilityOffer[] | undefined,
  selected: number,
  choice: NeedsYouOfferChoice | undefined,
): NeedsYouOffersView | undefined {
  if (!offers || offers.length === 0) return undefined
  const views = offers.map(offerView)
  const lead = views[selected] ?? views[0]
  if (!lead) return undefined
  return {
    lead,
    others: views.filter((v) => v !== lead),
    error: choice?.status === 'failed' ? choice.message : undefined,
  }
}

/** A card as it shows while a placement chosen on it is being added: settled, saying what is added. Pure. */
export function runNeedsYouChoosingCard(
  card: NeedsYouCard,
  choice: NeedsYouOfferChoice | undefined,
): NeedsYouCard {
  if (choice?.status !== 'adding' || !card.open) return card
  return { ...card, open: false, outcome: `Adding “${choice.title}”…` }
}

/** The choices with the item's placement on its way. Pure. */
export function startNeedsYouOfferChoice(
  choices: Readonly<Record<string, NeedsYouOfferChoice>>,
  itemId: string,
  title: string,
): Readonly<Record<string, NeedsYouOfferChoice>> {
  return { ...choices, [itemId]: { status: 'adding', title } }
}

/**
 * The choices once the item's choice is answered: done, it is the run's to
 * show; refused, the card says why. Pure.
 */
export function settleNeedsYouOfferChoice(
  choices: Readonly<Record<string, NeedsYouOfferChoice>>,
  itemId: string,
  error: string | undefined,
): Readonly<Record<string, NeedsYouOfferChoice>> {
  if (error !== undefined) return { ...choices, [itemId]: { status: 'failed', message: error } }
  return Object.fromEntries(Object.entries(choices).filter(([id]) => id !== itemId))
}
