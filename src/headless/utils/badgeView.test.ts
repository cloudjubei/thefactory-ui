import { describe, expect, it } from 'vitest'

import { computeBadgeCounts } from '../hooks/useBadgeCountsCore'
import { EMPTY_BADGE_STATE } from './badgeAggregation'
import type { BadgeState } from './badgeAggregationTypes'
import { badgeStateInView, finishedRunCount } from './badgeView'
import { NO_APP_RUNS } from './badgeViewConstants'
import { shellTabIndicator } from './navIndicator'

type Finished = Parameters<typeof finishedRunCount>[0][number]

const OPENED = '2026-03-01T10:00:00.000Z'
const LATER = Date.parse(OPENED) + 1

const finished = (over: Partial<Finished> = {}): Finished =>
  ({
    projectId: 'recipe-box',
    status: 'succeeded',
    ledger: [],
    plan: { steps: [], loops: [] },
    endedAt: LATER,
    ...over,
  }) as unknown as Finished

describe('finishedRunCount', () => {
  it('counts the project’s runs that finished since its App was opened', () => {
    const runs = [
      finished(),
      finished({ endedAt: LATER - 10 }),
      finished({ projectId: 'shelf' }),
      finished({ parentRunId: 'top' }),
      finished({ status: 'failed' }),
      finished({ status: 'running', endedAt: undefined }),
    ]
    expect(finishedRunCount(runs, 'recipe-box', OPENED)).toBe(1)
  })

  it('counts none while the App was never opened', () => {
    expect(finishedRunCount([finished()], 'recipe-box', undefined)).toBe(0)
  })
})

describe('badgeStateInView', () => {
  const state: BadgeState = {
    ...EMPTY_BADGE_STATE,
    chat_messages: { unread: 1, waiting: 2, thinking: true },
    git: { incoming: 1, uncommitted: 4 },
    tests: { failing: 3 },
    activity: { ...EMPTY_BADGE_STATE.activity, unseen: 1 },
    process: { running: 1, waiting: 1, failed: 0, unread: 0 },
  }

  it('changes nothing in Dev', () => {
    expect(badgeStateInView(state, { view: 'dev', metadata: {}, finishedRuns: 2 })).toBe(state)
  })

  it('leaves out what a hidden tab would clear, and counts finished runs as results', () => {
    expect(badgeStateInView(state, { view: 'template', metadata: {}, finishedRuns: 2 })).toEqual({
      ...state,
      git: { incoming: 0, uncommitted: 0 },
      tests: { failing: 0 },
      activity: { ...state.activity, unseen: 3 },
    })
    const gitOnly = { templateTabs: ['git'] }
    const shown = badgeStateInView(state, { view: 'template', metadata: gitOnly, finishedRuns: 0 })
    expect(shown.git).toEqual(state.git)
    expect(shown.chat_messages).toEqual(EMPTY_BADGE_STATE.chat_messages)
  })
})

describe('the runs of a project shown in the Template view', () => {
  const input = {
    chats: [],
    processes: { running: 1, waiting: 1, failed: 0, unread: 0 },
    signIn: { chats: [], runs: ['Example CLI'] },
    finishedRuns: 2,
  }
  const app = (counts: Parameters<typeof shellTabIndicator>[1], viewing = false) =>
    shellTabIndicator('app', counts, { viewing })
  const template = (over: Partial<Parameters<typeof computeBadgeCounts>[0]>) =>
    computeBadgeCounts({ chats: [], view: 'template', ...over })

  it('stay on Processes in Dev', () => {
    const counts = computeBadgeCounts({ ...input, view: 'dev' })
    expect(counts).toEqual(computeBadgeCounts(input))
    expect(counts.appRuns).toEqual(NO_APP_RUNS)
    expect(app(counts)).toEqual({ kind: 'none' })
  })

  it('are counted on App and no longer on Processes', () => {
    const counts = computeBadgeCounts({ ...input, view: 'template' })
    expect(shellTabIndicator('processes', counts, { viewing: false })).toEqual({ kind: 'none' })
    expect(counts.appRuns).toEqual({
      ...input.processes,
      finished: 2,
      signInExpired: ['Example CLI'],
    })
  })

  it('follow the person’s switch for run badges', () => {
    const counts = computeBadgeCounts({ ...input, view: 'template', enabled: { processes: false } })
    expect(counts.appRuns).toEqual(NO_APP_RUNS)
  })

  it('show what needs the person and what works even while the App is open', () => {
    const counts = template({ processes: { running: 1, waiting: 1, failed: 0, unread: 0 } })
    for (const viewing of [false, true]) {
      expect(app(counts, viewing)).toEqual({
        kind: 'ink',
        badge: {
          parts: [{ channel: 'processes', count: 1 }],
          running: 'activity',
          rollup: false,
        },
        title: 'needs you · the app is working',
      })
    }
  })

  it('count what finished until the App is opened', () => {
    const counts = template({ finishedRuns: 1 })
    expect(app(counts)).toMatchObject({
      badge: { parts: [{ channel: 'activity', count: 1 }] },
      title: 'something new is ready',
    })
    expect(app(counts, true)).toEqual({ kind: 'none' })
  })

  it('turn red when work could not be finished or a sign-in expired', () => {
    const failed = template({ processes: { running: 0, waiting: 1, failed: 1, unread: 0 } })
    expect(app(failed)).toMatchObject({
      badge: { parts: [{ channel: 'failed', count: 2 }] },
      title: 'something went wrong · needs you',
    })
    expect(app(template({ signIn: input.signIn }))).toMatchObject({
      badge: { parts: [{ channel: 'failed', count: 1 }] },
      title: 'Example CLI sign-in expired',
    })
  })
})
