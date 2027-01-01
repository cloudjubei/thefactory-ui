import { describe, expect, it } from 'vitest'

import { groupTicketMoveFailedLine, groupTicketMoveRows } from './groupTicketMove'
import { GROUP_TICKET_MOVE_COPY as COPY } from './groupTicketMoveConstants'

const REASON = 'The tracker refused: SHOP-412 cannot go from In review to Ready for QA.'
const moved = {
  ticketKey: 'SHOP-412',
  at: '2026-12-31T10:00:00.000Z',
  canRetry: false,
  move: { moved: true, status: 'Ready for QA', from: 'In review', current: 'Ready for QA' },
}
const refused = {
  ticketKey: 'SHOP-412',
  at: '2026-12-31T10:00:00.000Z',
  canRetry: true,
  move: {
    moved: false,
    status: 'Ready for QA',
    current: 'In review',
    error: 'SHOP-412 was not moved to Ready for QA.',
    reason: REASON,
  },
}

describe('groupTicketMoveRows', () => {
  it('says a moved ticket moved, and to where', () => {
    expect(groupTicketMoveRows([moved], false)).toEqual([
      {
        key: 'SHOP-412',
        badge: { label: 'Moved', tone: 'done' },
        line: 'SHOP-412 to Ready for QA',
        reason: undefined,
        canRetry: false,
      },
    ])
  })

  it('says a refused ticket is still where it was, with the tracker’s reason and Retry', () => {
    expect(groupTicketMoveRows([refused], false)).toEqual([
      {
        key: 'SHOP-412',
        badge: { label: 'Not moved', tone: 'stuck' },
        line: 'SHOP-412 is still In review',
        reason: REASON,
        canRetry: true,
      },
    ])
  })

  it('says it was not moved, and why in its own error, when neither its status now nor a reason is known', () => {
    const bare = {
      ...refused,
      canRetry: false,
      move: { moved: false, status: 'Ready for QA', error: 'Jira could not be reached.' },
    }
    expect(groupTicketMoveRows([bare], false)[0]).toMatchObject({
      line: 'SHOP-412 was not moved to Ready for QA',
      reason: 'Jira could not be reached.',
      canRetry: false,
    })
  })

  it('shows a ticket being retried as moved at once', () => {
    expect(groupTicketMoveRows([refused, { ...moved, ticketKey: 'SHOP-9' }], true)).toEqual([
      {
        key: 'SHOP-412',
        badge: { label: 'Moved', tone: 'done' },
        line: 'SHOP-412 to Ready for QA',
        reason: undefined,
        canRetry: true,
      },
      {
        key: 'SHOP-9',
        badge: { label: 'Moved', tone: 'done' },
        line: 'SHOP-9 to Ready for QA',
        reason: undefined,
        canRetry: false,
      },
    ])
  })

  it('leaves out a ticket whose move was never tried', () => {
    expect(
      groupTicketMoveRows([{ canRetry: false }, { ticketKey: 'SHOP-1', canRetry: false }], false),
    ).toEqual([])
  })
})

describe('groupTicketMoveFailedLine', () => {
  it('says the retry failed and where each refused ticket still is', () => {
    expect(groupTicketMoveFailedLine([refused])).toBe('Retry failed. SHOP-412 is still In review.')
  })

  it('says the retry failed and the ticket was not moved when its status now is not known', () => {
    expect(
      groupTicketMoveFailedLine([{ ...refused, move: { moved: false, status: 'Ready for QA' } }]),
    ).toBe('Retry failed. SHOP-412 was not moved to Ready for QA.')
  })

  it('names each ticket the retry left unmoved, none that moved', () => {
    expect(groupTicketMoveFailedLine([refused, moved, { ...refused, ticketKey: 'SHOP-7' }])).toBe(
      'Retry failed. SHOP-412 is still In review. SHOP-7 is still In review.',
    )
  })

  it('is the bare words when nothing is known of the tickets', () => {
    expect(groupTicketMoveFailedLine([])).toBe(COPY.retryFailed)
  })
})
