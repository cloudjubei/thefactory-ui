import { describe, expect, it } from 'vitest'

import { ticketFeedbackCard, ticketFeedbackPick, ticketFeedbackTime } from './ticketFeedback'
import { TICKET_FEEDBACK_COPY, TICKET_FEEDBACK_SOURCE } from './ticketFeedbackConstants'
import type {
  TicketFeedbackData,
  TicketFeedbackItem,
  TicketFeedbackLeg,
  TicketFeedbackState,
} from './ticketFeedbackTypes'

const NOW = Date.parse('2026-11-20T12:00:00.000Z')
const POST = 'https://acme.slack.com/archives/C1/p1700000500000100'
const API: TicketFeedbackLeg = { legId: 'leg-api', projectId: 'p-api', name: 'Shop API' }
const WEB: TicketFeedbackLeg = { legId: 'leg-web', projectId: 'p-web', name: 'Shop web' }

const slack = (over: Partial<TicketFeedbackItem> = {}): TicketFeedbackItem => ({
  id: 'slack:1.1',
  source: 'slack',
  author: 'Ana',
  text: 'Can the export keep the filters?',
  at: '2026-11-20T11:55:00.000Z',
  link: `${POST}?thread_ts=1`,
  ...over,
})
const github = (over: Partial<TicketFeedbackItem> = {}): TicketFeedbackItem => ({
  id: 'github:9',
  source: 'github',
  author: 'bo',
  text: 'Rename this route.',
  at: '2026-11-20T09:00:00.000Z',
  link: 'https://github.com/acme/web/pull/7#discussion_r9',
  projectId: 'p-web',
  ...over,
})
const data = (over: Partial<TicketFeedbackData> = {}): TicketFeedbackData => ({
  items: [slack(), github()],
  posted: { permalink: POST },
  problems: [],
  ...over,
})
const state = (over: Partial<TicketFeedbackState> = {}): TicketFeedbackState => ({
  data: data(),
  readError: null,
  asks: {},
  ...over,
})

describe('ticketFeedbackTime', () => {
  it('says when in a few words, then the day once a week has gone', () => {
    expect(ticketFeedbackTime('2026-11-20T11:59:40.000Z', NOW)).toBe(TICKET_FEEDBACK_COPY.justNow)
    expect(ticketFeedbackTime('2026-11-20T11:55:00.000Z', NOW)).toBe('5m ago')
    expect(ticketFeedbackTime('2026-11-20T09:00:00.000Z', NOW)).toBe('3h ago')
    expect(ticketFeedbackTime('2026-11-18T12:00:00.000Z', NOW)).toBe('2d ago')
    expect(ticketFeedbackTime('2026-11-02T08:00:00.000Z', NOW)).toBe('Nov 2')
    expect(ticketFeedbackTime('2025-11-02T08:00:00.000Z', NOW)).toBe('Nov 2, 2025')
  })

  it('says a time still to come, or unreadable, without inventing one', () => {
    expect(ticketFeedbackTime('2026-11-20T12:05:00.000Z', NOW)).toBe(TICKET_FEEDBACK_COPY.justNow)
    expect(ticketFeedbackTime('soon', NOW)).toBe('')
  })
})

describe('ticketFeedbackPick', () => {
  it('picks the repo a pull request comment is about up front', () => {
    expect(ticketFeedbackPick(github(), [API, WEB])).toEqual({
      needed: false,
      options: [
        { value: 'leg-api', label: 'Shop API' },
        { value: 'leg-web', label: 'Shop web' },
      ],
      legId: 'leg-web',
    })
  })

  it('asks which repo for a Slack reply when the group has more than one', () => {
    expect(ticketFeedbackPick(slack(), [API, WEB])).toMatchObject({ needed: true })
    expect(ticketFeedbackPick(slack(), [API, WEB]).legId).toBeUndefined()
  })

  it('takes the only repo there is, and asks when the named repo is not one to send back', () => {
    expect(ticketFeedbackPick(slack(), [API])).toMatchObject({ needed: false, legId: 'leg-api' })
    expect(ticketFeedbackPick(github({ projectId: 'p-gone' }), [API, WEB])).toMatchObject({
      needed: true,
    })
    expect(ticketFeedbackPick(github({ projectId: 'p-gone' }), [API])).toMatchObject({
      needed: false,
      legId: 'leg-api',
    })
  })

  it('leaves the repo to the server when there is none to pick from', () => {
    expect(ticketFeedbackPick(slack(), [])).toEqual({ needed: false, options: [] })
  })
})

describe('ticketFeedbackCard', () => {
  it('shows each item oldest first with its author, source, time, text and link', () => {
    const card = ticketFeedbackCard(state(), [API, WEB], NOW)
    expect(card).toMatchObject({
      title: TICKET_FEEDBACK_COPY.title,
      problems: [],
      postedLink: { label: TICKET_FEEDBACK_COPY.openPost, url: POST },
    })
    expect(card?.empty).toBeUndefined()
    expect(card?.items.map((item) => item.id)).toEqual(['slack:1.1', 'github:9'])
    expect(card?.items[1]).toEqual({
      id: 'github:9',
      author: 'bo',
      source: TICKET_FEEDBACK_SOURCE.github,
      time: '3h ago',
      at: github().at,
      text: 'Rename this route.',
      clamped: false,
      link: { label: TICKET_FEEDBACK_COPY.open, url: github().link },
      ask: {
        phase: 'ready',
        button: TICKET_FEEDBACK_COPY.ask,
        sentLabel: TICKET_FEEDBACK_COPY.sent,
        pick: ticketFeedbackPick(github(), [API, WEB]),
        confirm: {
          title: TICKET_FEEDBACK_COPY.confirmTitle,
          body: TICKET_FEEDBACK_COPY.confirmBodyTo('Shop web'),
          pickLabel: TICKET_FEEDBACK_COPY.pickLabel,
          noteLabel: TICKET_FEEDBACK_COPY.noteLabel,
          notePlaceholder: TICKET_FEEDBACK_COPY.notePlaceholder,
          confirm: TICKET_FEEDBACK_COPY.confirm,
          cancel: TICKET_FEEDBACK_COPY.cancel,
        },
      },
    })
    expect(card?.items[0]?.source).toEqual(TICKET_FEEDBACK_SOURCE.slack)
    expect(card?.items[0]?.ask.confirm.body).toBe(TICKET_FEEDBACK_COPY.confirmBodyPick)
  })

  it('says no feedback yet once posted with nobody writing, and nothing before it is posted', () => {
    expect(ticketFeedbackCard(state({ data: data({ items: [] }) }), [API], NOW)).toMatchObject({
      items: [],
      empty: TICKET_FEEDBACK_COPY.empty,
    })
    const unposted: TicketFeedbackData = { items: [], problems: [] }
    expect(ticketFeedbackCard(state({ data: unposted }), [API], NOW)).toBeUndefined()
    expect(ticketFeedbackCard(state({ data: undefined }), [API], NOW)).toBeUndefined()
  })

  it('clamps a long item, by length or by lines', () => {
    const long = ticketFeedbackCard(
      state({ data: data({ items: [slack({ text: 'x'.repeat(281) })] }) }),
      [API],
      NOW,
    )
    const lines = ticketFeedbackCard(
      state({ data: data({ items: [slack({ text: 'a\nb\nc\nd\ne' })] }) }),
      [API],
      NOW,
    )
    const fits = ticketFeedbackCard(
      state({ data: data({ items: [slack({ text: 'a\nb\nc\nd' })] }) }),
      [API],
      NOW,
    )
    expect(long?.items[0]?.clamped).toBe(true)
    expect(lines?.items[0]?.clamped).toBe(true)
    expect(fits?.items[0]?.clamped).toBe(false)
  })

  it('opens only web links', () => {
    const card = ticketFeedbackCard(
      state({
        data: data({ items: [slack({ link: 'javascript:alert(1)' })], posted: { permalink: 'x' } }),
      }),
      [API],
      NOW,
    )
    expect(card?.items[0]?.link).toBeUndefined()
    expect(card?.postedLink).toBeUndefined()
  })

  it('shows sent back at once while the ask goes, and once sent', () => {
    for (const status of ['sending', 'sent'] as const) {
      const card = ticketFeedbackCard(state({ asks: { 'github:9': { status } } }), [API, WEB], NOW)
      expect(card?.items[1]?.ask.phase).toBe('sent')
      expect(card?.items[0]?.ask.phase).toBe('ready')
    }
  })

  it('rolls a refused ask back to ready with why', () => {
    const card = ticketFeedbackCard(
      state({ asks: { 'github:9': { status: 'failed', error: 'Not parked.' } } }),
      [API, WEB],
      NOW,
    )
    expect(card?.items[1]?.ask).toMatchObject({ phase: 'ready', error: 'Not parked.' })
  })

  it('shows what could not be read quietly, and a read that failed after one that worked', () => {
    const card = ticketFeedbackCard(
      state({ data: data({ problems: ['GitHub could not be read.'] }), readError: 'down' }),
      [API],
      NOW,
    )
    expect(card).toMatchObject({ problems: ['GitHub could not be read.'], readError: 'down' })
  })
})
