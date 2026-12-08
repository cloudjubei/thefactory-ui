import type { TicketPreview, TicketStatusLozengeView } from './ticketCardTypes'
import type { TicketSite } from './ticketLinksTypes'
import type { TicketProvider } from './ticketProviderTypes'

/** Where a ticket's status move stands. */
export type TicketStatusMoveOutcome =
  | 'asking'
  | 'moving'
  | 'moved'
  | 'failed'
  | 'declined'
  | 'cancelled'

/** How the statuses of a move are drawn: two lozenges and an arrow, or one line of text. */
export type TicketStatusMoveLayout = 'lozenges' | 'line'

/** What a status move's view is read from. */
export interface TicketStatusMoveInput {
  /** The ticket system the move is in, by the tool that makes it; absent for Jira. */
  provider?: TicketProvider | undefined
  /** The call's arguments: Jira's `issueKey`, `transition` and `comment`; Azure DevOps's `id` and `state`. */
  args?: unknown
  result?: unknown
  resultType?: string
  /** The ticket as its preview reads it now, for an ask: nothing has moved, so this is where it stands. */
  preview?: TicketPreview | undefined
  /** The chat's ticket site, to link the ticket before any answer names its link: only one of the move's own system. */
  site?: TicketSite | undefined
  /**
   * The status an ask's move leads to, as the host read it from the ticket's
   * transitions beside the ask: how an ask the agent made by transition id
   * shows where it goes.
   */
  askedTo?: TicketMoveStatus | undefined
}

/** A status as the host names one: its name and its category. */
export interface TicketMoveStatus {
  status: string
  /** The status's category: new, indeterminate or done. */
  statusCategory?: string
}

/** What is known of where an ask's move leads, read once per ask. */
export type TicketMoveAskState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'failed' }
  | { kind: 'ready'; to?: TicketMoveStatus }

/**
 * A ticket's status move as its tool row and its ask show it: the ticket, the
 * statuses it moves between, the comment sent with it, and how it ended. A move
 * that failed or was refused has no statuses, only why.
 */
export interface TicketStatusMoveView {
  key: string
  /** The ticket system it moves in: the mark it shows and where it opens. */
  provider: TicketProvider
  /** The ticket in its system; absent when no web link to it is known. */
  url?: string
  title?: string
  /** The status it leaves: after a move, what was read before it; on an ask, where it stands now. */
  from?: TicketStatusLozengeView
  /** The status it moves to: what the move answered, else the target the agent asked for. */
  to?: TicketStatusLozengeView
  /** The statuses as one line of text. */
  line?: string
  comment?: string
  outcome: TicketStatusMoveOutcome
  note: string
  /** Why it did not move, in the words given. */
  error?: string
}

/** A status move's arguments as one shape, whichever ticket system it is in. */
export interface TicketMoveArgs {
  key?: string
  /** The target as the agent named it: a Jira transition or status, an Azure DevOps state. */
  target?: string
  comment?: string
}
