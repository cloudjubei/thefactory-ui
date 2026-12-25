import { describe, expect, it } from 'vitest'
import {
  goalAgo,
  goalBudget,
  goalCost,
  goalDay,
  goalDuration,
  goalNumber,
  goalSpent,
  goalStamp,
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

  it('prints money: cents for a charge, none for a total, and a budget’s own cents', () => {
    expect(goalCost(19.7)).toBe('$19.70')
    expect(goalSpent(1257.6)).toBe('$1,258')
    expect(goalBudget(1250)).toBe('$1,250')
    expect(goalBudget(99.5)).toBe('$99.50')
  })

  it('says a number that was not read instead of making one up', () => {
    expect(goalNumber(undefined)).toBe('—')
    expect(goalNumber(0)).toBe('0')
    expect(goalNumber(1200)).toBe('1,200')
  })
})
