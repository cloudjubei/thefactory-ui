import { describe, expect, it } from 'vitest'

import { formatWaitedFor, processGroupLegWaitingOnYou } from './processGroupLegWaiting'

const MIN = 60_000
const HOUR = 60 * MIN
const PARKED_AT = 1_765_000_000_000

const parked = (parkedAt = PARKED_AT) => ({
  status: 'parked' as const,
  park: { reason: 'step-failed' as const, message: 'Checks failed', parkedAt },
})

describe('formatWaitedFor', () => {
  it('reads in whole minutes under an hour, never zero', () => {
    expect(formatWaitedFor(0)).toBe('1m')
    expect(formatWaitedFor(-5_000)).toBe('1m')
    expect(formatWaitedFor(59_000)).toBe('1m')
    expect(formatWaitedFor(25 * MIN + 40_000)).toBe('25m')
    expect(formatWaitedFor(59 * MIN + 59_000)).toBe('59m')
  })

  it('reads in whole hours up to two days, then in days', () => {
    expect(formatWaitedFor(HOUR)).toBe('1h')
    expect(formatWaitedFor(3 * HOUR + 50 * MIN)).toBe('3h')
    expect(formatWaitedFor(47 * HOUR + 59 * MIN)).toBe('47h')
    expect(formatWaitedFor(48 * HOUR)).toBe('2d')
    expect(formatWaitedFor(5 * 24 * HOUR + 23 * HOUR)).toBe('5d')
  })
})

describe('processGroupLegWaitingOnYou', () => {
  it('says how long a leg that needs the person has waited, from its run’s park', () => {
    expect(
      processGroupLegWaitingOnYou(
        { status: 'needs-you' },
        parked(),
        PARKED_AT + 3 * HOUR + 5 * MIN,
      ),
    ).toBe('Waiting on you · 3h')
  })

  it('keeps counting while the leg stays parked on the same stop', () => {
    const now = PARKED_AT + 13 * HOUR
    expect(processGroupLegWaitingOnYou({ status: 'needs-you' }, parked(), now)).toBe(
      'Waiting on you · 13h',
    )
  })

  it('says nothing for a leg that is running, held by its manager or waiting by itself', () => {
    const now = PARKED_AT + HOUR
    expect(processGroupLegWaitingOnYou({ status: 'running' }, parked(), now)).toBeUndefined()
    expect(processGroupLegWaitingOnYou({ status: 'manager-on-it' }, parked(), now)).toBeUndefined()
    expect(processGroupLegWaitingOnYou({ status: 'waiting' }, parked(), now)).toBeUndefined()
  })

  it('says nothing until its run is read, or once the run is no longer parked', () => {
    const now = PARKED_AT + HOUR
    expect(processGroupLegWaitingOnYou({ status: 'needs-you' }, undefined, now)).toBeUndefined()
    expect(
      processGroupLegWaitingOnYou({ status: 'needs-you' }, { status: 'running' }, now),
    ).toBeUndefined()
    expect(
      processGroupLegWaitingOnYou({ status: 'needs-you' }, { status: 'parked' }, now),
    ).toBeUndefined()
  })
})
