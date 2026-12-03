import type { ProcessDecisionClient } from 'thefactory-tools/types'
import type { ProcessDeliveryLink } from './processDeliveryTypes'
import type { ProcessStatusTone } from './processView'

/** Where a piece of feedback was written. */
export type TicketFeedbackSource = 'slack' | 'github'

/** One reply in Slack or comment on a pull request, after the ticket update was posted. */
export interface TicketFeedbackItem {
  id: string
  source: TicketFeedbackSource
  author: string
  text: string
  /** ISO time it was written. */
  at: string
  link: string
  /** The repo it is about; absent for a Slack reply. */
  projectId?: string
}

/** What `GET /process-group-runs/:id/ticket-feedback` answers. */
export interface TicketFeedbackData {
  /** Oldest first; empty while nothing was posted. */
  items: TicketFeedbackItem[]
  /** The posted ticket update; absent while nothing was posted. */
  posted?: { permalink: string }
  /** What could not be read, in sentences. */
  problems: string[]
}

/** What "Ask for changes" sends, beside who decided where. */
export interface TicketFeedbackAskOptions {
  legId?: string
  note?: string
}

/** The body of `POST …/ticket-feedback/ask-for-changes`. */
export type TicketFeedbackAskBody = TicketFeedbackAskOptions & {
  itemId: string
  decidedVia: ProcessDecisionClient
}

/** One item's "Ask for changes": on its way, sent, or refused with why. */
export type TicketFeedbackAsk =
  | { status: 'sending' }
  | { status: 'sent' }
  | { status: 'failed'; error: string }

/** A group run's ticket feedback, as `TicketFeedbackStore` keeps it. */
export interface TicketFeedbackState {
  data: TicketFeedbackData | undefined
  readError: string | null
  /** Each item asked about, by item id. */
  asks: Readonly<Record<string, TicketFeedbackAsk>>
}

/** A repo's part of the group that can be sent back. */
export interface TicketFeedbackLeg {
  legId: string
  projectId: string
  name: string
}

/** Which repo's part "Ask for changes" sends back. */
export interface TicketFeedbackPickView {
  /** The person has to pick: nothing ties the item to one repo. */
  needed: boolean
  options: { value: string; label: string }[]
  /** The repo picked up front, when the item names one. */
  legId?: string
}

/** One item's "Ask for changes". Sent shows at once, before the answer. */
export interface TicketFeedbackAskView {
  phase: 'ready' | 'sent'
  button: string
  sentLabel: string
  error?: string
  pick: TicketFeedbackPickView
  confirm: {
    title: string
    body: string
    pickLabel: string
    noteLabel: string
    notePlaceholder: string
    confirm: string
    cancel: string
  }
}

/** One piece of feedback on the card. */
export interface TicketFeedbackItemView {
  id: string
  author: string
  source: { label: string; tone: ProcessStatusTone }
  /** When, in a few words. */
  time: string
  at: string
  text: string
  /** Long enough to show clamped, with a way to read it all. */
  clamped: boolean
  link?: ProcessDeliveryLink
  ask: TicketFeedbackAskView
}

/** The feedback card under a posted ticket update. */
export interface TicketFeedbackCardView {
  title: string
  items: TicketFeedbackItemView[]
  /** Shown while nobody wrote anything yet. */
  empty?: string
  problems: string[]
  readError?: string
  postedLink?: ProcessDeliveryLink
}
