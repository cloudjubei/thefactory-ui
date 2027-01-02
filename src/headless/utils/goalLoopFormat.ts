import type { GoalRoundView } from 'thefactory-tools/types'
import { formatCostUSD } from './costDetails'
import {
  GOAL_LOOP_BUDGET_CENTS_COMMA,
  GOAL_LOOP_BUDGET_PATTERN,
  GOAL_LOOP_COPY,
  GOAL_LOOP_NO_NUMBER,
  GOAL_UNDER_A_MINUTE_MS,
} from './goalLoopViewConstants'

const MIN_MS = 60_000
const HOUR_MS = 60 * MIN_MS
const DAY_MS = 24 * HOUR_MS
const HOURS_BEFORE_DAYS = 36

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const TIME = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** The first letter as a sentence begins with it. Pure. */
export function goalCapital(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** A text that ends as a sentence does. Pure. */
export function goalSentence(text: string): string {
  return /[.!?…]$/.test(text) ? text : `${text}.`
}

/** What a round tried, or its number while it has said nothing of it: its agent never started. Pure. */
export function goalRoundTried({ n, tried }: { n: number; tried: string }): string {
  return tried || GOAL_LOOP_COPY.roundName(n)
}

/** Which round a round goes on from, to put right what that one broke: “repairs round 16”. Absent where it began afresh. Pure. */
export function goalRoundRepairs(
  round: Pick<GoalRoundView, 'repairs'> | undefined,
): string | undefined {
  const { lead, name } = GOAL_LOOP_COPY.repairs
  return round?.repairs === undefined ? undefined : `${lead} ${name(round.repairs)}`
}

/** The goal's number, or that it was not read. Pure. */
export function goalNumber(value: number | undefined): string {
  return value === undefined ? GOAL_LOOP_NO_NUMBER : value.toLocaleString('en-US')
}

/** A charge: `$19.70`, or `about $19.70` while a part of it is an estimate. Pure. */
export function goalCost(usd: number, estimatedUsd?: number): string {
  const cost = formatCostUSD(usd) ?? GOAL_LOOP_NO_NUMBER
  return estimatedUsd ? GOAL_LOOP_COPY.about(cost) : cost
}

/** A budget in whole dollars, with its cents only when it has some: `$1,250`. Pure. */
export function goalBudget(usd: number): string {
  const digits = Number.isInteger(usd) ? 0 : 2
  return `$${usd.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}

/** A typed budget in dollars, its cents and thousands commas read: `$1,250.50`, or `250,50` from a keypad with no point. Anything else is none. Pure. */
export function goalBudgetOf(text: string): number | undefined {
  const typed = text.trim().replace(GOAL_LOOP_BUDGET_CENTS_COMMA, '$1.$2')
  const [, amount] = GOAL_LOOP_BUDGET_PATTERN.exec(typed) ?? []
  const usd = Number(amount?.replace(/,/g, ''))
  return usd > 0 ? usd : undefined
}

/** `37m`, `1h 05m`. Pure. */
export function goalDuration(ms: number): string {
  const minutes = Math.max(0, Math.round(ms / MIN_MS))
  if (minutes < 60) return `${minutes}m`
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

/** How long something took: `31m`, or `under 1m` for what rounds to nothing. Pure. */
export function goalTook(ms: number): string {
  return ms < GOAL_UNDER_A_MINUTE_MS ? GOAL_LOOP_COPY.work.under : goalDuration(ms)
}

/** `22 to 41m`, `52m to 1h 10m`, `up to 3m`, or one time where both read the same. Pure. */
export function goalDurationRange(leastMs: number, mostMs: number): string {
  const [least, most] = [goalTook(leastMs), goalTook(mostMs)]
  if (least === most) return least
  if (leastMs < GOAL_UNDER_A_MINUTE_MS) return GOAL_LOOP_COPY.work.next.upTo(most)
  return GOAL_LOOP_COPY.range(Math.round(mostMs / MIN_MS) < 60 ? least.slice(0, -1) : least, most)
}

/** `12 min ago`, `22 h ago`, `3 days ago`. Pure. */
export function goalAgo(now: number, then: number): string {
  const ms = Math.max(0, now - then)
  if (ms < HOUR_MS) return `${Math.round(ms / MIN_MS)} min ago`
  const hours = Math.round(ms / HOUR_MS)
  return hours < HOURS_BEFORE_DAYS ? `${hours} h ago` : `${Math.round(ms / DAY_MS)} days ago`
}

/** `14 Dec`, in the reader's own time zone. Pure. */
export function goalDay(at: number): string {
  return DAY.format(at)
}

/** `08:24`, in the reader's own time zone. Pure. */
export function goalTime(at: number): string {
  return TIME.format(at)
}

/** `15:05`, or `25 Dec, 15:05` on another day than `now`. Pure. */
export function goalClock(at: number, now: number): string {
  return goalDay(at) === goalDay(now) ? goalTime(at) : goalStamp(at)
}

/** `24 Dec, 08:24`. Pure. */
export function goalStamp(at: number): string {
  return `${goalDay(at)}, ${goalTime(at)}`
}
