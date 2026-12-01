import { CLOCK_MONTHS, SLACK_SETTINGS_TEXT as TEXT } from './colleagueReviewSourceConstants'
import type { ReviewReadHealthView, ReviewSourceHealth } from './colleagueReviewSourceTypes'
import { timeAgo } from './time'

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * A moment as a clock in local time: "06:06" today, "Nov 28, 06:06" on
 * another day this year, "Dec 31, 2025, 22:10" in another year; empty when
 * the time cannot be read. Pure.
 */
export function clockTime(iso: string, now: number): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  const clock = `${pad(at.getHours())}:${pad(at.getMinutes())}`
  const today = new Date(now)
  const sameYear = at.getFullYear() === today.getFullYear()
  if (sameYear && at.getMonth() === today.getMonth() && at.getDate() === today.getDate()) {
    return clock
  }
  const day = `${CLOCK_MONTHS[at.getMonth()]} ${at.getDate()}`
  return sameYear ? `${day}, ${clock}` : `${day}, ${at.getFullYear()}, ${clock}`
}

/**
 * The watch's health in one quiet line: since when it has not read and why
 * once reads fail in a row, else how long ago it last read; `undefined`
 * while there is nothing to tell. Pure.
 */
export function reviewReadHealthView(
  health: ReviewSourceHealth | undefined,
  now: number,
): ReviewReadHealthView | undefined {
  if (!health) return undefined
  if (health.failuresInRow > 0 && health.failingSince) {
    const since = clockTime(health.lastReadAt ?? health.failingSince, now)
    return {
      state: 'failing',
      line: TEXT.notReadSince(since, health.lastFailure?.error ?? TEXT.readFailedWhy),
      signInAgain: health.lastFailure?.signInAgain === true,
    }
  }
  if (!health.lastReadAt) return undefined
  return {
    state: 'reading',
    line: TEXT.lastReadAgo(timeAgo(now, Date.parse(health.lastReadAt))),
    signInAgain: false,
  }
}
