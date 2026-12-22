/**
 * The days of a CLI plan: typed and worded in its fields, and the renewals a
 * day of the month gives — held within shorter months. Days are `YYYY-MM-DD`,
 * UTC. Pure.
 */

import { usageDay } from './usagePage'

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MONTH = /^(\d{1,2})\s+([a-z]+)\.?(?:\s+(\d{4}))?$/
const MONTH_DAY = /^([a-z]+)\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?$/
const DAY_MS = 86_400_000
const NEAR_DAYS = 182

const dayMs = (day: string): number => Date.parse(`${day}T00:00:00Z`)

function isoOf(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1) return null
  return date.toISOString().slice(0, 10)
}

function monthOf(word: string): number | undefined {
  const index = MONTHS.findIndex((m) => word.length >= 3 && word.startsWith(m))
  return index >= 0 ? index + 1 : undefined
}

/** A plan's day as its field shows it: `24 Sep`, with the year when it is over half a year from today. */
export function cliPlanDayText(day: string, today: string): string {
  const near = Math.abs(dayMs(day) - dayMs(today)) <= NEAR_DAYS * DAY_MS
  return near ? usageDay(day) : usageDay(day, '')
}

/**
 * The day typed in a plan's day field, or `null` when it is not one. `past`
 * takes only days up to today, a day and month with no year being the last
 * such day; `any` takes the such day nearest today.
 */
export function cliPlanDayFromText(
  text: string,
  today: string,
  when: 'past' | 'any',
): string | null {
  const typed = text.trim().toLowerCase()
  const iso = ISO_DAY.exec(typed)
  const dayMonth = DAY_MONTH.exec(typed)
  const monthDay = MONTH_DAY.exec(typed)
  let day: string | null = null
  if (iso) {
    day = isoOf(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  } else if (dayMonth || monthDay) {
    const [dayText, monthText, yearText] = dayMonth
      ? [dayMonth[1]!, dayMonth[2]!, dayMonth[3]]
      : [monthDay![2]!, monthDay![1]!, monthDay![3]]
    const month = monthOf(monthText)
    if (month === undefined) return null
    const thisYear = Number(today.slice(0, 4))
    const date = Number(dayText)
    if (yearText) {
      day = isoOf(Number(yearText), month, date)
    } else if (when === 'past') {
      day = isoOf(thisYear, month, date)
      if (day && day > today) day = isoOf(thisYear - 1, month, date)
    } else {
      const near = (d: string | null) => (d ? Math.abs(dayMs(d) - dayMs(today)) : Infinity)
      day = [thisYear - 1, thisYear, thisYear + 1]
        .map((year) => isoOf(year, month, date))
        .reduce((best, d) => (near(d) < near(best) ? d : best), null as string | null)
    }
  }
  if (!day) return null
  return when === 'past' && day > today ? null : day
}

/** The renewal of the month `day` falls in: `renewDay`, or the month's last day when it is shorter. */
function renewalInMonth(year: number, month: number, renewDay: number): string {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return isoOf(year, month, Math.min(renewDay, last))!
}

/** The last renewal on or before `day`. */
export function cliPlanRenewalOnOrBefore(day: string, renewDay: number): string {
  const [year, month] = day.split('-').map(Number) as [number, number]
  const here = renewalInMonth(year, month, renewDay)
  if (here <= day) return here
  return month === 1
    ? renewalInMonth(year - 1, 12, renewDay)
    : renewalInMonth(year, month - 1, renewDay)
}

/** The first renewal on or after `day`. */
export function cliPlanRenewalOnOrAfter(day: string, renewDay: number): string {
  const [year, month] = day.split('-').map(Number) as [number, number]
  const here = renewalInMonth(year, month, renewDay)
  if (here >= day) return here
  return month === 12
    ? renewalInMonth(year + 1, 1, renewDay)
    : renewalInMonth(year, month + 1, renewDay)
}

/** The last renewal strictly before `day`. */
export function cliPlanRenewalBefore(day: string, renewDay: number): string {
  const previous = new Date(dayMs(day) - DAY_MS).toISOString().slice(0, 10)
  return cliPlanRenewalOnOrBefore(previous, renewDay)
}

/** A day of the month as an ordinal: `1st`, `2nd`, `3rd`, `11th`, `22nd`. */
export function cliPlanOrdinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13
  const suffix = teen
    ? 'th'
    : (({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th')
  return `${n}${suffix}`
}
