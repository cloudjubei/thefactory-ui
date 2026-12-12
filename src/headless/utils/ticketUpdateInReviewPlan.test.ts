import { describe, expect, it } from 'vitest'

import { TICKET_UPDATE_COPY } from './ticketUpdateConstants'
import { ticketUpdateInReviewPlanView } from './ticketUpdateInReviewPlan'

describe('ticketUpdateInReviewPlanView', () => {
  const warning = 'Posting won’t move ABC-1 to in review.'

  it('says where posting moves the ticket, in the tone of a move made', () => {
    expect(
      ticketUpdateInReviewPlanView({ ticketKeys: ['ABC-1'], status: 'In Review' }, false),
    ).toEqual({
      line: TICKET_UPDATE_COPY.postingMoves('ABC-1', 'In Review'),
      failed: false,
      canRetry: false,
      retrying: false,
      button: '',
    })
  })

  it('names every ticket it moves', () => {
    expect(
      ticketUpdateInReviewPlanView({ ticketKeys: ['4638', '4639'], status: 'Ready For QA' }, false)
        ?.line,
    ).toBe('Posting moves 4638 and 4639 to Ready For QA.')
  })

  it('says nothing for work that takes no ticket', () => {
    expect(
      ticketUpdateInReviewPlanView({ ticketKeys: [], status: 'In Review' }, false),
    ).toBeUndefined()
  })

  it('says why posting will not move it, in the tone of a move that failed, whatever the status', () => {
    for (const plan of [
      { ticketKeys: ['ABC-1'], warning },
      { ticketKeys: ['ABC-1'], status: 'In Review', warning },
    ]) {
      expect(ticketUpdateInReviewPlanView(plan, false)).toMatchObject({
        line: warning,
        failed: true,
        canRetry: false,
      })
    }
  })

  it('says nothing once posted, for no ticket, or with neither a status nor a warning', () => {
    expect(ticketUpdateInReviewPlanView({ ticketKeys: ['ABC-1'], warning }, true)).toBeUndefined()
    expect(ticketUpdateInReviewPlanView(undefined, false)).toBeUndefined()
    expect(ticketUpdateInReviewPlanView({ ticketKeys: ['ABC-1'] }, false)).toBeUndefined()
  })
})
