import { describe, expect, it } from 'vitest'
import { clockTime, reviewReadHealthView } from './reviewSourceHealth'
import type { ReviewSourceHealth } from './colleagueReviewSourceTypes'

const local = (y: number, mo: number, d: number, h: number, mi: number) =>
  new Date(y, mo, d, h, mi).getTime()
const iso = (ms: number) => new Date(ms).toISOString()
const NOW = local(2026, 10, 29, 9, 30)

describe('clockTime', () => {
  it('is the hour and minute, two digits each, on the same day', () => {
    expect(clockTime(iso(local(2026, 10, 29, 6, 6)), NOW)).toBe('06:06')
    expect(clockTime(iso(local(2026, 10, 29, 0, 0)), NOW)).toBe('00:00')
    expect(clockTime(iso(local(2026, 10, 29, 23, 59)), NOW)).toBe('23:59')
  })

  it('puts the day first on another day of the same year', () => {
    expect(clockTime(iso(local(2026, 10, 28, 18, 5)), NOW)).toBe('Nov 28, 18:05')
    expect(clockTime(iso(local(2026, 0, 3, 7, 45)), NOW)).toBe('Jan 3, 07:45')
  })

  it('adds the year in another year', () => {
    expect(clockTime(iso(local(2025, 11, 31, 22, 10)), NOW)).toBe('Dec 31, 2025, 22:10')
    expect(clockTime(iso(local(2025, 10, 29, 6, 6)), NOW)).toBe('Nov 29, 2025, 06:06')
  })

  it('is empty for a time it cannot read', () => {
    expect(clockTime('not a time', NOW)).toBe('')
    expect(clockTime('', NOW)).toBe('')
  })
})

describe('reviewReadHealthView', () => {
  const ago = (minutes: number) => iso(NOW - minutes * 60_000)

  it('says nothing without health, or before anything was read or failed', () => {
    expect(reviewReadHealthView(undefined, NOW)).toBeUndefined()
    expect(reviewReadHealthView({ failuresInRow: 0 }, NOW)).toBeUndefined()
  })

  it('says how long ago the last read was while reads succeed', () => {
    expect(reviewReadHealthView({ lastReadAt: ago(2), failuresInRow: 0 }, NOW)).toEqual({
      state: 'reading',
      line: 'Last read 2 minutes ago',
      signInAgain: false,
    })
    expect(reviewReadHealthView({ lastReadAt: ago(0), failuresInRow: 0 }, NOW)).toMatchObject({
      line: 'Last read just now',
    })
  })

  it('keeps reading once a failure was followed by a success', () => {
    const recovered: ReviewSourceHealth = {
      lastReadAt: ago(1),
      lastFailure: { at: ago(3), error: 'Slack needs a new sign-in', signInAgain: true },
      failuresInRow: 0,
    }
    expect(reviewReadHealthView(recovered, NOW)).toEqual({
      state: 'reading',
      line: 'Last read 1 minute ago',
      signInAgain: false,
    })
  })

  it('says since when it has not read, and why, once reads fail in a row', () => {
    const failing: ReviewSourceHealth = {
      lastReadAt: iso(local(2026, 10, 29, 6, 6)),
      lastFailure: { at: ago(1), error: 'Slack conversations.replies: ratelimited' },
      failuresInRow: 4,
      failingSince: iso(local(2026, 10, 29, 6, 8)),
    }
    expect(reviewReadHealthView(failing, NOW)).toEqual({
      state: 'failing',
      line: 'Not read since 06:06 — Slack conversations.replies: ratelimited',
      signInAgain: false,
    })
  })

  it('counts from the first failure when nothing was read since the server started', () => {
    const neverRead: ReviewSourceHealth = {
      lastFailure: { at: ago(1), error: 'the Slack connection is gone' },
      failuresInRow: 1,
      failingSince: iso(local(2026, 10, 28, 21, 15)),
    }
    expect(reviewReadHealthView(neverRead, NOW)).toMatchObject({
      state: 'failing',
      line: 'Not read since Nov 28, 21:15 — the Slack connection is gone',
    })
  })

  it('offers a new sign-in only when the failure needs one', () => {
    const signIn: ReviewSourceHealth = {
      lastReadAt: iso(local(2026, 10, 29, 8, 0)),
      lastFailure: { at: ago(1), error: 'Slack needs a new sign-in', signInAgain: true },
      failuresInRow: 2,
      failingSince: ago(20),
    }
    expect(reviewReadHealthView(signIn, NOW)).toEqual({
      state: 'failing',
      line: 'Not read since 08:00 — Slack needs a new sign-in',
      signInAgain: true,
    })
  })

  it('gives a plain reason when the failure is not told', () => {
    expect(
      reviewReadHealthView({ lastReadAt: ago(30), failuresInRow: 1, failingSince: ago(5) }, NOW),
    ).toMatchObject({ state: 'failing', line: expect.stringMatching(/ — the read failed$/) })
  })

  it('stays reading when failures are counted without a start', () => {
    expect(
      reviewReadHealthView(
        { lastReadAt: ago(2), lastFailure: { at: ago(1), error: 'x' }, failuresInRow: 1 },
        NOW,
      ),
    ).toMatchObject({ state: 'reading', line: 'Last read 2 minutes ago' })
    expect(
      reviewReadHealthView({ lastFailure: { at: ago(1), error: 'x' }, failuresInRow: 1 }, NOW),
    ).toBeUndefined()
  })
})
