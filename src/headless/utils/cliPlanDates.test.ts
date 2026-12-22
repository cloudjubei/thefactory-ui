import { describe, expect, it } from 'vitest'

import {
  cliPlanDayFromText,
  cliPlanDayText,
  cliPlanOrdinal,
  cliPlanRenewalBefore,
  cliPlanRenewalOnOrAfter,
  cliPlanRenewalOnOrBefore,
} from './cliPlanDates'

describe('cliPlanDayText and cliPlanDayFromText', () => {
  const today = '2026-12-21'

  it('words a day within half a year of today by day and month, one further with its year', () => {
    expect(cliPlanDayText('2026-09-24', today)).toBe('24 Sep')
    expect(cliPlanDayText('2027-01-27', today)).toBe('27 Jan')
    expect(cliPlanDayText('2025-11-03', today)).toBe('3 Nov 2025')
    expect(cliPlanDayText('2027-08-01', today)).toBe('1 Aug 2027')
  })

  it('reads a day and month as the last such day up to today', () => {
    expect(cliPlanDayFromText('24 Sep', today, 'past')).toBe('2026-09-24')
    expect(cliPlanDayFromText(' sep 24 ', today, 'past')).toBe('2026-09-24')
    expect(cliPlanDayFromText('21 Dec', today, 'past')).toBe('2026-12-21')
    expect(cliPlanDayFromText('28 Dec', today, 'past')).toBe('2025-12-28')
  })

  it('reads a day with its year, and an ISO day', () => {
    expect(cliPlanDayFromText('3 Nov 2025', today, 'past')).toBe('2025-11-03')
    expect(cliPlanDayFromText('3 November 2025', today, 'past')).toBe('2025-11-03')
    expect(cliPlanDayFromText('2025-11-03', today, 'past')).toBe('2025-11-03')
  })

  it.each([
    ['blank', ''],
    ['words', 'last spring'],
    ['a day after today', '22 Dec 2026'],
    ['an ISO day after today', '2027-01-02'],
    ['a day the month does not have', '31 Sep'],
    ['an ISO day the month does not have', '2025-02-30'],
    ['no day', 'Sep'],
    ['an unknown month', '4 Smarch'],
  ])('refuses %s', (_, text) => {
    expect(cliPlanDayFromText(text, today, 'past')).toBeNull()
  })
})

describe('cliPlanDayFromText any', () => {
  const today = '2026-12-21'

  it('reads a day and month as the such day nearest today, ahead or behind', () => {
    expect(cliPlanDayFromText('27 Jan', today, 'any')).toBe('2027-01-27')
    expect(cliPlanDayFromText('27 Dec', today, 'any')).toBe('2026-12-27')
    expect(cliPlanDayFromText('1 Oct', today, 'any')).toBe('2026-10-01')
    expect(cliPlanDayFromText('2027-03-01', today, 'any')).toBe('2027-03-01')
  })

  it('refuses what is not a day', () => {
    expect(cliPlanDayFromText('soon', today, 'any')).toBeNull()
    expect(cliPlanDayFromText('31 Sep', today, 'any')).toBeNull()
  })
})

describe('renewals', () => {
  it('finds the last renewal on or before a day, held within a short month', () => {
    expect(cliPlanRenewalOnOrBefore('2026-09-24', 27)).toBe('2026-08-27')
    expect(cliPlanRenewalOnOrBefore('2026-09-27', 27)).toBe('2026-09-27')
    expect(cliPlanRenewalOnOrBefore('2026-12-10', 31)).toBe('2026-11-30')
    expect(cliPlanRenewalOnOrBefore('2027-01-05', 27)).toBe('2026-12-27')
  })

  it('finds the first renewal on or after a day, and the last one before it', () => {
    expect(cliPlanRenewalOnOrAfter('2026-12-21', 27)).toBe('2026-12-27')
    expect(cliPlanRenewalOnOrAfter('2026-12-28', 27)).toBe('2027-01-27')
    expect(cliPlanRenewalOnOrAfter('2027-02-01', 31)).toBe('2027-02-28')
    expect(cliPlanRenewalBefore('2026-12-27', 27)).toBe('2026-11-27')
  })

  it('names days as ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 31].map(cliPlanOrdinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '23rd',
      '31st',
    ])
  })
})
