import type { GetProcessGroupRunTicketMoveResponse } from '../api/generated'
import type { ProcessStatusTone } from './processView'

/** A group run's ticket move as the backend answers it: one per ticket, nothing before one was tried. */
export type GroupTicketMoveView = GetProcessGroupRunTicketMoveResponse[number]

/** One ticket's line of the Ticket section under a finished group run's pull requests. */
export type GroupTicketMoveRow = {
  key: string
  /** Moved or Not moved. */
  badge: { label: string; tone: ProcessStatusTone }
  /** `SHOP-412 to Ready for QA`, or `SHOP-412 is still In review`. */
  line: string
  /** The tracker's own words for why it was not moved. */
  reason: string | undefined
  /** The tracker refused the move: Retry is offered. */
  canRetry: boolean
}
