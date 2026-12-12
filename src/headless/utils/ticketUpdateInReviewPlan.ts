import { wordList } from './costDetails'
import { TICKET_UPDATE_COPY } from './ticketUpdateConstants'
import type { TicketUpdateInReviewPlan, TicketUpdateInReviewView } from './ticketUpdateTypes'

/**
 * The line an update not posted yet shows about its tickets: where posting
 * moves them, every one named, or — in the tone of a move that failed — why
 * posting will not. Nothing once posted, or for work with no ticket. Pure.
 */
export function ticketUpdateInReviewPlanView(
  plan: TicketUpdateInReviewPlan | undefined,
  posted: boolean,
): TicketUpdateInReviewView | undefined {
  if (!plan || posted || plan.ticketKeys.length === 0) return undefined
  const line =
    plan.warning ??
    (plan.status
      ? TICKET_UPDATE_COPY.postingMoves(wordList(plan.ticketKeys), plan.status)
      : undefined)
  if (!line) return undefined
  return { line, failed: !!plan.warning, canRetry: false, retrying: false, button: '' }
}
