import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  readTicketFeedback: vi.fn(),
  askForTicketFeedbackChanges: vi.fn(),
}))
vi.mock('../api/ticketFeedbackApi', () => api)

import type { GroupSignOffData } from '../utils/groupSignOffTypes'
import { TICKET_FEEDBACK_COPY } from '../utils/ticketFeedbackConstants'
import type { TicketFeedbackData } from '../utils/ticketFeedbackTypes'
import { TicketFeedbackStore } from './ticketFeedbackStore'

const FEEDBACK: TicketFeedbackData = {
  items: [
    {
      id: 'slack:1.1',
      source: 'slack',
      author: 'Ana',
      text: 'Keep the filters.',
      at: '2026-11-20T11:55:00.000Z',
      link: 'https://acme.slack.com/archives/C1/p11',
    },
  ],
  posted: { permalink: 'https://acme.slack.com/archives/C1/p1' },
  problems: [],
}
const SIGN_OFF = { groupRunId: 'grun1' } as GroupSignOffData

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const store = () => new TicketFeedbackStore('grun1', () => 'web')

beforeEach(() => {
  api.readTicketFeedback.mockReset().mockResolvedValue(FEEDBACK)
  api.askForTicketFeedbackChanges.mockReset().mockResolvedValue(SIGN_OFF)
})

describe('TicketFeedbackStore', () => {
  it('reads its group run’s feedback, once for reads asked together', async () => {
    const feedback = store()
    await Promise.all([feedback.refresh(), feedback.refresh()])
    expect(api.readTicketFeedback).toHaveBeenCalledTimes(1)
    expect(api.readTicketFeedback).toHaveBeenCalledWith('grun1')
    expect(feedback.getState()).toEqual({ data: FEEDBACK, readError: null, asks: {} })
  })

  it('says why a read failed, keeping what it read before', async () => {
    const feedback = store()
    await feedback.refresh()
    api.readTicketFeedback.mockRejectedValue(new Error('down'))
    await feedback.refresh()
    expect(feedback.getState()).toMatchObject({ data: FEEDBACK, readError: 'down' })
  })

  it('shows the ask sent at once, with who decided where, then keeps it sent', async () => {
    const feedback = store()
    await feedback.refresh()
    const sent = deferred<GroupSignOffData>()
    api.askForTicketFeedbackChanges.mockReturnValue(sent.promise)
    const asking = feedback.askForChanges('slack:1.1', { legId: 'leg-web', note: 'Please' })
    expect(feedback.getState().asks).toEqual({ 'slack:1.1': { status: 'sending' } })
    sent.resolve(SIGN_OFF)
    expect(await asking).toBe(true)
    expect(feedback.getState().asks).toEqual({ 'slack:1.1': { status: 'sent' } })
    expect(api.askForTicketFeedbackChanges).toHaveBeenCalledWith('grun1', {
      itemId: 'slack:1.1',
      legId: 'leg-web',
      note: 'Please',
      decidedVia: 'web',
    })
  })

  it('sends nothing for an empty note or no repo', async () => {
    const feedback = store()
    await feedback.askForChanges('slack:1.1', { note: '  ' })
    expect(api.askForTicketFeedbackChanges).toHaveBeenCalledWith('grun1', {
      itemId: 'slack:1.1',
      decidedVia: 'web',
    })
  })

  it('makes a repeat press the same press, and sends nothing once sent', async () => {
    const feedback = store()
    const sent = deferred<GroupSignOffData>()
    api.askForTicketFeedbackChanges.mockReturnValue(sent.promise)
    const first = feedback.askForChanges('slack:1.1', {})
    const second = feedback.askForChanges('slack:1.1', { note: 'again' })
    sent.resolve(SIGN_OFF)
    expect(await Promise.all([first, second])).toEqual([true, true])
    expect(await feedback.askForChanges('slack:1.1', {})).toBe(true)
    expect(api.askForTicketFeedbackChanges).toHaveBeenCalledTimes(1)
  })

  it('rolls back with why when refused, and asks again on the next press', async () => {
    const feedback = store()
    const refused = deferred<GroupSignOffData>()
    api.askForTicketFeedbackChanges.mockReturnValueOnce(refused.promise)
    const asking = feedback.askForChanges('slack:1.1', {})
    expect(feedback.getState().asks['slack:1.1']).toEqual({ status: 'sending' })
    refused.reject(new Error('The group is not waiting at its sign-off.'))
    expect(await asking).toBe(false)
    expect(feedback.getState().asks).toEqual({
      'slack:1.1': { status: 'failed', error: 'The group is not waiting at its sign-off.' },
    })
    expect(await feedback.askForChanges('slack:1.1', {})).toBe(true)
    expect(feedback.getState().asks).toEqual({ 'slack:1.1': { status: 'sent' } })
  })

  it('says a refusal with no words of its own in the card’s', async () => {
    const feedback = store()
    api.askForTicketFeedbackChanges.mockRejectedValue({})
    expect(await feedback.askForChanges('slack:1.1', {})).toBe(false)
    expect(feedback.getState().asks['slack:1.1']).toEqual({
      status: 'failed',
      error: TICKET_FEEDBACK_COPY.failed,
    })
  })

  it('says where the person decided as the app says it at the press', async () => {
    let client: 'web' | 'mobile' = 'web'
    const feedback = new TicketFeedbackStore('grun1', () => client)
    client = 'mobile'
    await feedback.askForChanges('slack:1.1', {})
    expect(api.askForTicketFeedbackChanges.mock.calls[0]?.[1]).toMatchObject({
      decidedVia: 'mobile',
    })
  })
})
