import { describe, expect, it } from 'vitest'
import {
  goalAgo,
  goalBudget,
  goalCost,
  goalDay,
  goalDuration,
  goalDurationRange,
  goalNumber,
  goalStamp,
  goalTook,
} from './goalLoopFormat'

const MIN = 60_000
const HOUR = 60 * MIN

describe('the goal loop’s numbers and times in words', () => {
  it.each([
    [0, '0m'],
    [37 * MIN, '37m'],
    [59.6 * MIN, '1h 00m'],
    [65 * MIN, '1h 05m'],
    [-5, '0m'],
  ])('reads %i ms as %s', (ms, text) => expect(goalDuration(ms)).toBe(text))

  it('calls what rounds to nothing under a minute, once it is done or in a range', () => {
    expect(goalTook(0.4 * MIN)).toBe('under 1m')
    expect(goalTook(0.5 * MIN)).toBe('1m')
    expect(goalDurationRange(22 * MIN, 41 * MIN)).toBe('22 to 41m')
    expect(goalDurationRange(52 * MIN, 70 * MIN)).toBe('52m to 1h 10m')
    expect(goalDurationRange(0.2 * MIN, 3 * MIN)).toBe('up to 3m')
    expect(goalDurationRange(0.1 * MIN, 0.2 * MIN)).toBe('under 1m')
  })

  it.each([
    [0, '0 min ago'],
    [12 * MIN, '12 min ago'],
    [22 * HOUR, '22 h ago'],
    [35 * HOUR, '35 h ago'],
    [36 * HOUR, '2 days ago'],
    [5 * 24 * HOUR, '5 days ago'],
    [-HOUR, '0 min ago'],
  ])('reads %i ms back as %s', (ms, text) => expect(goalAgo(1e12, 1e12 - ms)).toBe(text))

  it('prints a day and a time in the reader’s own zone', () => {
    const at = new Date(2026, 11, 4, 8, 5).getTime()
    expect(goalDay(at)).toBe('4 Dec')
    expect(goalStamp(at)).toBe('4 Dec, 08:05')
    expect(goalStamp(new Date(2026, 11, 4, 0, 5).getTime())).toBe('4 Dec, 00:05')
  })

  it('prints money: a charge with its cents, however small, and a budget with those it has', () => {
    expect(goalCost(19.7)).toBe('$19.70')
    expect(goalCost(0.1)).toBe('$0.10')
    expect(goalCost(0.004)).toBe('$0.0040')
    expect(goalBudget(1250)).toBe('$1,250')
    expect(goalBudget(99.5)).toBe('$99.50')
  })

  it('says a number that was not read instead of making one up', () => {
    expect(goalNumber(undefined)).toBe('—')
    expect(goalNumber(0)).toBe('0')
    expect(goalNumber(1200)).toBe('1,200')
  })
})
