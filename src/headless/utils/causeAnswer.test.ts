import { describe, expect, it, vi } from 'vitest'

import {
  causeAnsweredLine,
  causeCardsShown,
  causeMissedLine,
  causeMissedToast,
  causeMissWhy,
  NO_CAUSE_ANSWERS,
  withCauseAnswer,
  withCauseReplies,
} from './causeAnswer'
import type { CauseAnswersSent, CauseMissWhy } from './causeAnswerTypes'
import type { SupervisorCauseAskView } from './supervisorCauseAskTypes'

const SCOPE = { kind: 'project' as const, projectId: 'recipes' }

const cause = (...asks: string[]): SupervisorCauseAskView =>
  ({
    key: 'disk',
    title: `${asks.length} runs stopped on one cause`,
    count: asks.length,
    answers: [
      { label: `Try again — all ${asks.length}`, one: { choice: 'retry', label: 'Try again' } },
      { label: 'Wait for the manager', one: { choice: 'wait-for-manager' }, waits: true },
    ],
    runs: asks.map((key) => ({
      runId: key.split(':')[0],
      title: `Run ${key.split(':')[0]}`,
      scope: SCOPE,
      ask: { key },
    })),
  }) as SupervisorCauseAskView

/** An answer for a, b and c, replied to by the runs in `took`; none while one is still to reply. */
const sent = (took: Readonly<Record<string, 'taken' | CauseMissWhy>>): CauseAnswersSent => {
  const { sent: going, id } = withCauseAnswer(
    NO_CAUSE_ANSWERS,
    cause('a:1', 'b:1', 'c:1'),
    'Try again',
  )
  return Object.keys(took).length < 3 ? going : withCauseReplies(going, id, took, true)
}
const refusal = (status: number, code?: string) => ({
  isAxiosError: true,
  response: { status, data: { code } },
})

describe('causeMissWhy', () => {
  it('says a run had moved on only when the host named its stop as gone', () => {
    expect(causeMissWhy(refusal(409, 'stop-moved-on'))).toBe('moved-on')
    for (const err of [
      refusal(409, 'busy'),
      refusal(500),
      refusal(400),
      new Error('Network Error'),
    ])
      expect(causeMissWhy(err)).toBe('failed')
  })

  it('words the two apart', () => {
    expect(causeMissedLine({ title: 'Print', why: 'moved-on' })).toBe(
      '“Print” had moved on, so it did not take the answer.',
    )
    expect(causeMissedLine({ title: 'Print', why: 'failed' })).not.toMatch(/moved on/)
  })
})

describe('causeMissedToast', () => {
  it('says what the card does, stays until it is closed, and opens the run', () => {
    const onOpenRun = vi.fn()
    const run = { runId: 'c', title: 'Print', scope: SCOPE, why: 'moved-on' as const }
    const toast = causeMissedToast(run, onOpenRun)
    expect(toast).toMatchObject({
      description: causeMissedLine(run),
      variant: 'warning',
      durationMs: 0,
      signedInOnly: true,
    })
    toast.action?.onClick()
    expect(onOpenRun).toHaveBeenCalledWith('c', SCOPE)
    expect(causeMissedToast({ ...run, why: 'failed' }, onOpenRun).variant).toBe('error')
  })
})

describe('causeCardsShown', () => {
  it('shows each cause as it is while nothing was sent', () => {
    const live = cause('a:1', 'b:1')
    expect(causeCardsShown([live], NO_CAUSE_ANSWERS)).toEqual([{ key: 'disk', cause: live }])
  })

  it('keeps the card as it was sent while the answer is on its way, whatever leaves the list', () => {
    for (const live of [[], [cause('b:1', 'c:1')]]) {
      const cards = causeCardsShown(live, sent({ 'a:1': 'taken' }))
      expect(cards.map((c) => [c.key, c.cause.count, c.answered])).toEqual([
        ['disk', 3, { label: 'Try again', taken: 3, missed: [] }],
      ])
    }
  })

  it('lets the card go once every run took it', () => {
    const all = { 'a:1': 'taken', 'b:1': 'taken', 'c:1': 'taken' } as const
    expect(causeCardsShown([], sent(all))).toEqual([])
    expect(causeCardsShown([cause('a:9', 'b:9')], sent(all))).toHaveLength(1)
  })

  it('names the run it missed, and counts the others', () => {
    const [card, ...rest] = causeCardsShown(
      [],
      sent({ 'a:1': 'taken', 'b:1': 'taken', 'c:1': 'moved-on' }),
    )
    expect(rest).toEqual([])
    expect(card?.answered?.missed).toEqual([
      { runId: 'c', title: 'Run c', scope: SCOPE, why: 'moved-on' },
    ])
    expect(causeAnsweredLine(3, card!.answered!)).toBe('Answered for 2 of 3 runs: Try again.')
    expect(causeAnsweredLine(3, { label: 'Try again', taken: 3, missed: [] })).toBe(
      'Answered for all 3 runs: Try again.',
    )
  })

  it('asks again for new stops on the cause and for ones the answer did not reach', () => {
    const missed = sent({ 'a:1': 'taken', 'b:1': 'failed', 'c:1': 'failed' })
    const keys = (live: SupervisorCauseAskView) => causeCardsShown([live], missed).map((c) => c.key)
    expect(keys(cause('b:1', 'c:1'))).toEqual(['disk', 'disk:again:1'])
    expect(keys(cause('a:9', 'd:1'))).toEqual(['disk', 'disk:again:1'])
    expect(keys(cause('a:1'))).toEqual(['disk'])
  })

  it('asks again only for the runs that did not take the answer, saying how many they are', () => {
    const missed = sent({ 'a:1': 'taken', 'b:1': 'failed', 'c:1': 'moved-on' })
    const [, again] = causeCardsShown([cause('a:1', 'b:1', 'c:1', 'd:1')], missed)
    expect(again?.cause.runs.map((run) => run.ask.key)).toEqual(['b:1', 'd:1'])
    expect([again?.cause.count, again?.cause.title]).toEqual([2, '2 runs stopped on one cause'])
    expect(again?.cause.answers.map((a) => a.label)).toEqual([
      'Try again — all 2',
      'Wait for the manager',
    ])
  })
})
