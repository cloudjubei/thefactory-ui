import { formatCostUSD } from './costDetails'
import { GOAL_LOOP_COPY, GOAL_LOOP_NO_NUMBER } from './goalLoopViewConstants'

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

/** What a round tried, or its number while it has said nothing of it: its agent never started. Pure. */
export function goalRoundTried({ n, tried }: { n: number; tried: string }): string {
  return tried || GOAL_LOOP_COPY.roundName(n)
}

/** The goal's number, or that it was not read. Pure. */
export function goalNumber(value: number | undefined): string {
  return value === undefined ? GOAL_LOOP_NO_NUMBER : value.toLocaleString('en-US')
}

/** A charge: `$19.70`. Pure. */
export function goalCost(usd: number): string {
  return formatCostUSD(usd) ?? GOAL_LOOP_NO_NUMBER
}

/** A budget in whole dollars, with its cents only when it has some: `$1,250`. Pure. */
export function goalBudget(usd: number): string {
  const digits = Number.isInteger(usd) ? 0 : 2
  return `$${usd.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`
}

/** What was spent, to the dollar: `$258`. Pure. */
export function goalSpent(usd: number): string {
  return `$${Math.round(usd).toLocaleString('en-US')}`
}

/** `37m`, `1h 05m`. Pure. */
export function goalDuration(ms: number): string {
  const minutes = Math.max(0, Math.round(ms / MIN_MS))
  if (minutes < 60) return `${minutes}m`
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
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

/** `24 Dec, 08:24`. Pure. */
export function goalStamp(at: number): string {
  return `${goalDay(at)}, ${goalTime(at)}`
}
