import type { ProcessNeedsYouResolution } from 'thefactory-tools/types'

import type { RunNeedsYouOfferActions } from './runNeedsYouOffersTypes'

/** What an open card's ✓ records for the person: fine as it is, or the agent's deferral kept. */
export type NeedsYouResolveAction = {
  /** The button's name, saying what it does. */
  label: string
  kind: 'resolved' | 'deferred'
  /** The reason it records: the agent's, for a deferral kept. */
  summary?: string
}

/** One "Needs you" item as its card shows it. */
export type NeedsYouCard = {
  /** The item's id — `processNeedsYouItemId` of its words. */
  id: string
  /** The item as the report put it — what Discuss quotes. */
  text: string
  /** Its leading phrase, when it leads with one; else the whole item. */
  title: string
  /** The rest of it, when it led with a title. */
  body: string | undefined
  /** Not settled yet: the card offers Discuss and ✓. */
  open: boolean
  /** How it was settled, in a line. */
  outcome: string | undefined
  /** What its ✓ records. */
  resolve: NeedsYouResolveAction
}

/** The "Needs you" section as cards, with the line its header says. */
export type NeedsYouCardsView = {
  cards: NeedsYouCard[]
  /** How many are not settled yet. */
  openCount: number
  summary: string
  /** Something still waits on the reader. */
  attention: boolean
}

/** The item a "Needs you" link opened the run on: brought into view and lit once per `seq`. */
export type RunNeedsYouFocus = { itemId: string; seq: number }

/** What a run's sign-off lets its "Needs you" cards do — given by the pipeline that shows them. */
export type RunNeedsYouActions = {
  /** How a person settled the items, by id — the run's own record. */
  resolutions: Readonly<Record<string, ProcessNeedsYouResolution>> | undefined
  /** The project the run works in, whose items alone are cards; absent for a run that spans its group. */
  projectId: string | undefined
  /** Open the run's chat with the item quoted, ready to send. */
  onDiscuss: (card: NeedsYouCard) => void
  /** Record the card's ✓ (`card.resolve`): fine as it is, or the agent's deferral kept. */
  onResolve: (card: NeedsYouCard) => void
  /** Hand every open item to the manager in the run's chat, to weigh and propose a course for each. */
  onTriage?: (cards: readonly NeedsYouCard[]) => void
  /** Choose where a new piece an item asks about goes, from the placements it offers. */
  offers?: RunNeedsYouOfferActions
  /** The item a link opened the run on: the report is shown and the item brought into view, lit. */
  focus?: RunNeedsYouFocus
}
