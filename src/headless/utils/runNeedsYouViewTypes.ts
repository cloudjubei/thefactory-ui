import type { ProcessNeedsYouResolution } from 'thefactory-tools/types'

import type { ChatAttachmentFile } from '../api/chatAttachmentUploadTypes'
import type { HostProofAdd, HostProofDraft, HostProofFeature } from './hostProofTypes'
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
  /** The filed proof that covers it, by evidence id. */
  evidenceIds?: string[]
}

/** The "Needs you" section as cards, with the line its header says. */
export type NeedsYouCardsView = {
  cards: NeedsYouCard[]
  /** How many are not settled yet. */
  openCount: number
  /** The decision the run waits on the person for, while it is parked. */
  decision: string | undefined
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
  /** The evidence store the run files into (`evidenceHomeOf`): where a covered item's proof is read from. */
  evidenceStore?: string
  /** Proof from the person's own machine filed against an item, settling it covered by that proof. */
  proof?: RunNeedsYouProofActions
}

/** How a run's "Needs you" cards take proof from the person's own machine. */
export type RunNeedsYouProofActions = {
  /** Files one piece of proof under the run being signed off. */
  add: HostProofAdd
  /** The run's features, any of which the proof may also prove. */
  features?: readonly HostProofFeature[]
  /** The app's file picker, where it has no browser one. */
  pickFiles?: () => Promise<ChatAttachmentFile[]>
  /** Settle the item covered by the filed proof, in `summary`'s words: whether it was recorded. */
  onSettle: (card: NeedsYouCard, evidenceIds: string[], summary: string) => Promise<boolean>
}

/** Proof being filed for the cards: the form open, the items shown covered while filing, and why one was not. */
export type NeedsYouProofState = {
  /** The card whose form is open. */
  formFor: string | undefined
  /** The cards shown covered while their proof is filed, by id, with the words it records. */
  proving: Readonly<Record<string, string>>
  /** Why a card's proof did not go through, by id. */
  errors: Readonly<Record<string, string>>
}

/** Proof for a run's "Needs you" cards, as they file it. */
export type NeedsYouProof = NeedsYouProofState & {
  open: (cardId: string) => void
  close: () => void
  /** File the form's proof against the card and settle it, shown covered at once. */
  file: (card: NeedsYouCard, draft: HostProofDraft) => void
}
