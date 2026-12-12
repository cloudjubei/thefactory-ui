import { describe, expect, it } from 'vitest'

import { TICKET_UPDATE_COPY } from './ticketUpdateConstants'
import { ticketUpdateInReviewPlanView } from './ticketUpdateInReviewPlan'

describe('ticketUpdateInReviewPlanView', () => {
  const warning = 'Posting won’t move ABC-1 to in review.'

  it('says where posting moves the ticket, in the tone of a move made', () => {
    expect(
      ticketUpdateInReviewPlanView({ ticketKey: 'ABC-1', status: 'In Review' }, false),
    ).toEqual({
      line: TICKET_UPDATE_COPY.postingMoves('ABC-1', 'In Review'),
      failed: false,
      canRetry: false,
      retrying: false,
      button: '',
    })
  })

  it('says why posting will not move it, in the tone of a move that failed, whatever the status', () => {
    for (const plan of [
      { ticketKey: 'ABC-1', warning },
      { ticketKey: 'ABC-1', status: 'In Review', warning },
    ]) {
      expect(ticketUpdateInReviewPlanView(plan, false)).toMatchObject({
        line: warning,
        failed: true,
        canRetry: false,
      })
    }
  })

  it('says nothing once posted, for no ticket, or with neither a status nor a warning', () => {
    expect(ticketUpdateInReviewPlanView({ ticketKey: 'ABC-1', warning }, true)).toBeUndefined()
    expect(ticketUpdateInReviewPlanView(undefined, false)).toBeUndefined()
    expect(ticketUpdateInReviewPlanView({ ticketKey: 'ABC-1' }, false)).toBeUndefined()
  })
})
