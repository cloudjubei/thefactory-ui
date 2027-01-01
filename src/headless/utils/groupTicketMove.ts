import { GROUP_TICKET_MOVE_COPY as COPY } from './groupTicketMoveConstants'
import type { GroupTicketMoveRow, GroupTicketMoveView } from './groupTicketMoveTypes'

type TriedMove = GroupTicketMoveView & {
  ticketKey: string
  move: NonNullable<GroupTicketMoveView['move']>
}

const tried = (view: GroupTicketMoveView): view is TriedMove =>
  view.ticketKey !== undefined && view.move !== undefined

const unmovedLine = ({ ticketKey, move }: TriedMove): string =>
  move.current ? COPY.stillIn(ticketKey, move.current) : COPY.notMovedTo(ticketKey, move.status)

/**
 * The Ticket section's lines: each ticket whose move was tried, Moved to its
 * status or Not moved with where it still is and the tracker's reason. While
 * `retrying`, a refused one shows as moved at once. Pure.
 */
export function groupTicketMoveRows(
  views: readonly GroupTicketMoveView[],
  retrying: boolean,
): GroupTicketMoveRow[] {
  return views.filter(tried).map((view) => {
    const moved = view.move.moved || (retrying && view.canRetry)
    return {
      key: view.ticketKey,
      badge: moved ? { label: COPY.moved, tone: 'done' } : { label: COPY.notMoved, tone: 'stuck' },
      line: moved ? COPY.movedTo(view.ticketKey, view.move.status) : unmovedLine(view),
      reason: moved ? undefined : (view.move.reason ?? view.move.error),
      canRetry: view.canRetry,
    }
  })
}

/** The red line a failed Retry leaves: that it failed, and where each ticket it left unmoved still is. Pure. */
export function groupTicketMoveFailedLine(views: readonly GroupTicketMoveView[]): string {
  return [
    COPY.retryFailed,
    ...views
      .filter(tried)
      .filter((view) => !view.move.moved)
      .map((view) => `${unmovedLine(view)}.`),
  ].join(' ')
}
