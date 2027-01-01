import type { GroupTicketMoveView } from 'thefactory-ui/headless'
import { FixtureRefusal, type FixtureRoutes } from './onFixtures'

/** How a finished group run's ticket move stands on the board. */
export type GroupTicketMoveCase = 'moved' | 'not-moved' | 'moving' | 'retry-failed'

const AT = '2026-12-31T10:00:00.000Z'

const MOVED: GroupTicketMoveView = {
  ticketKey: 'SHOP-412',
  at: AT,
  canRetry: false,
  move: {
    moved: true,
    status: 'Ready for QA',
    from: 'In review',
    current: 'Ready for QA',
    detail: 'SHOP-412 moved from In review to Ready for QA.',
  },
}

const REFUSED: GroupTicketMoveView = {
  ticketKey: 'SHOP-412',
  at: AT,
  canRetry: true,
  move: {
    moved: false,
    status: 'Ready for QA',
    current: 'In review',
    error: 'SHOP-412 was not moved to Ready for QA.',
    reason: 'The tracker refused: SHOP-412 cannot go from In review to Ready for QA.',
  },
}

const noop = () => {}

/** The ticket move reads and Retry the board's case answers: a Retry that waits, or one refused. */
export function groupTicketMoveRoutes(which: GroupTicketMoveCase): FixtureRoutes {
  return {
    '/api/v1/process-group-runs/{groupRunId}/ticket-move': () =>
      which === 'moved' ? [MOVED] : [REFUSED],
    'POST /api/v1/process-group-runs/{groupRunId}/ticket-move/retry': () => {
      if (which === 'moving') return new Promise(noop)
      throw new FixtureRefusal(409, { error: 'The tracker refused the move again.' })
    },
  }
}
