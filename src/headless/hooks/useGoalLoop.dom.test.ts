import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GoalLoopAnswer } from 'thefactory-tools/types'

const api = vi.hoisted(() => ({
  goOnGoalLoop: vi.fn(),
  lookAtGoalLoop: vi.fn(),
  raiseGoalLoopBudget: vi.fn(),
  readGoalLoop: vi.fn(),
  readGoalLoopDiff: vi.fn(),
  reviveGoalLoop: vi.fn(),
  signOffGoalLoop: vi.fn(),
  startGoalLoop: vi.fn(),
  stopGoalLoop: vi.fn(),
}))
const socket = vi.hoisted(() => ({
  update: undefined as ((answer: unknown) => void) | undefined,
  reconnect: undefined as (() => void) | undefined,
}))
const ws = vi.hoisted(() => ({
  on: vi.fn((_event: string, handler: (answer: unknown) => void) => {
    socket.update = handler
    return () => {
      socket.update = undefined
    }
  }),
  onReconnect: vi.fn((handler: () => void) => {
    socket.reconnect = handler
    return () => {
      socket.reconnect = undefined
    }
  }),
}))
vi.mock('../api/goalLoopApi', () => api)
vi.mock('../api/ApiContext', () => ({ useApi: () => ({ ws, client: 'web' }) }))
vi.mock('../api/AuthContext', () => ({ useAuth: () => ({ token: 't' }) }))

import { GOAL_LOOP_LOOK_AFTER_MS } from '../utils/goalLoopViewConstants'
import {
  GOAL_NOW,
  goalAnswer,
  goalLoop,
  goalLoopAtSignOff,
  goalLoopAtWork,
} from '../utils/testUtils/goalLoopFakes'
import { useGoalLoop } from './useGoalLoop'
import { useGoalLoopNavState } from './useGoalLoopNavState'

const EMPTY_DIFF = { baseRef: '', headRef: '', files: [], insertions: 0, deletions: 0 }
const now = () => GOAL_NOW

async function opened(answer: GoalLoopAnswer) {
  api.readGoalLoop.mockResolvedValue(answer)
  const hook = renderHook(() => useGoalLoop('shop', { now }))
  await act(async () => {})
  return hook
}

beforeEach(() => {
  vi.useFakeTimers()
  for (const fn of Object.values(api)) fn.mockReset().mockResolvedValue(goalAnswer())
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useGoalLoop', () => {
  it('shows the project’s loop and follows the socket, its reconnects included', async () => {
    const { result } = await opened(goalAnswer(goalLoopAtWork()))
    expect(result.current.dashboard?.header.tone.label).toBe('Working')
    expect(result.current.rounds.rows).toHaveLength(4)
    act(() => socket.update?.(goalAnswer(goalLoopAtSignOff())))
    expect(result.current.dashboard?.needs?.title).toBe('Sign off 1 kept change')
    api.readGoalLoop.mockResolvedValue(goalAnswer(goalLoop({ state: 'reached' })))
    await act(async () => socket.reconnect?.())
    expect(result.current.dashboard?.banner?.kind).toBe('reached')
  })

  it('notes a look only after a moment, and once more on leaving', async () => {
    const answer = goalAnswer(goalLoopAtWork())
    api.lookAtGoalLoop.mockResolvedValue(answer)
    const brief = await opened(answer)
    await act(async () => vi.advanceTimersByTime(GOAL_LOOP_LOOK_AFTER_MS - 1))
    brief.unmount()
    expect(api.lookAtGoalLoop).not.toHaveBeenCalled()

    api.lookAtGoalLoop.mockResolvedValue(answer)
    const { result, unmount } = await opened(answer)
    await act(async () => vi.advanceTimersByTime(GOAL_LOOP_LOOK_AFTER_MS))
    expect(api.lookAtGoalLoop).toHaveBeenCalledTimes(1)
    expect(result.current.dashboard?.since?.rounds).toBe('2 rounds')
    unmount()
    expect(api.lookAtGoalLoop).toHaveBeenCalledTimes(2)
  })

  it('reads the changes of the sign-off it opens, and lets Approve work after the last one', async () => {
    api.readGoalLoopDiff.mockResolvedValue(EMPTY_DIFF)
    const { result } = await opened(goalAnswer(goalLoopAtSignOff()))
    expect(api.readGoalLoopDiff).not.toHaveBeenCalled()
    expect(result.current.canApprove).toBe(false)
    await act(async () => result.current.openSignOff())
    expect(result.current.panel?.kind).toBe('sign-off')
    expect(api.readGoalLoopDiff.mock.calls.map(([, ref]) => ref)).toEqual([
      { from: 'c1', commit: 'c3' },
      { from: 'dev1', commit: 'whole1' },
    ])
    expect(result.current.canApprove).toBe(true)
    expect(result.current.diffOf({ from: 'c1', commit: 'c3' }).state).toBe('read')
    api.signOffGoalLoop.mockResolvedValue(goalAnswer(goalLoopAtWork()))
    await act(async () => void (await result.current.approve()))
    expect(result.current.panel).toBeUndefined()
    expect(result.current.dashboard?.live?.title).toBe('Round 5')
  })

  it('opens a round, and closes the panel when the round is gone', async () => {
    api.readGoalLoopDiff.mockResolvedValue(EMPTY_DIFF)
    const { result } = await opened(goalAnswer(goalLoopAtWork()))
    await act(async () => result.current.openRound(1))
    expect(result.current.panel).toMatchObject({ kind: 'round', n: 1, later: 2 })
    await act(async () => result.current.openRound(5))
    expect(result.current.panel).toBeUndefined()
    await act(async () => result.current.openRound(4))
    expect(api.readGoalLoopDiff).toHaveBeenCalledTimes(1)
    act(() => result.current.closePanel())
    expect(result.current.panel).toBeUndefined()
  })

  it('does not open the next sign-off by itself once the open one was decided elsewhere', async () => {
    api.readGoalLoopDiff.mockResolvedValue(EMPTY_DIFF)
    const { result } = await opened(goalAnswer(goalLoopAtSignOff()))
    await act(async () => result.current.openSignOff())
    act(() => socket.update?.(goalAnswer(goalLoopAtWork())))
    expect(result.current.panel).toBeUndefined()
    await act(async () => socket.update?.(goalAnswer(goalLoopAtSignOff())))
    expect(result.current.dashboard?.needs?.title).toBe('Sign off 1 kept change')
    expect(result.current.panel).toBeUndefined()
  })

  it('offers a way back from a new loop’s start, and none where there is no loop', async () => {
    const { result } = await opened(goalAnswer(goalLoop({ state: 'reached' })))
    expect(result.current.start.back).toBeUndefined()
    act(() => result.current.chooseNew())
    expect(result.current.dashboard).toBeUndefined()
    act(() => result.current.start.back?.())
    expect(result.current.dashboard).toBeDefined()
    cleanup()

    const none = await opened(goalAnswer(undefined))
    expect(none.result.current.start.back).toBeUndefined()
  })

  it('starts a loop on the chosen goal once a budget is typed', async () => {
    const { result } = await opened(goalAnswer())
    expect(result.current.dashboard).toBeUndefined()
    expect(result.current.start.canStart).toBe(false)
    act(() => {
      result.current.start.choose('goal-2')
      result.current.start.setBudget('$1,250.50')
      result.current.start.modelChip.onPickCli('codex', undefined, 'gpt-5')
    })
    expect(result.current.start).toMatchObject({ budget: '$1,250.50', canStart: true })
    api.startGoalLoop.mockResolvedValue(goalAnswer(goalLoopAtWork()))
    await act(async () => void (await result.current.start.go()))
    expect(api.startGoalLoop).toHaveBeenCalledWith({
      projectId: 'shop',
      goalId: 'goal-2',
      spendCapUsd: 1250.5,
      runner: 'cli',
      cliTool: 'codex',
      cliModel: 'gpt-5',
      decidedVia: 'web',
    })
    expect(result.current.dashboard?.header.name).toBe('What breaks?')
  })
})

describe('useGoalLoopNavState', () => {
  it('follows the project’s loop, and no other project’s', async () => {
    api.readGoalLoop.mockResolvedValue(goalAnswer(goalLoopAtWork()))
    const { result } = renderHook(() => useGoalLoopNavState('shop'))
    await act(async () => {})
    expect(result.current).toBe('working')
    act(() => socket.update?.({ ...goalAnswer(), projectId: 'other' }))
    expect(result.current).toBe('working')
    act(() => socket.update?.(goalAnswer(goalLoopAtSignOff())))
    expect(result.current).toBe('needs')
  })

  it('reads nothing without a project', async () => {
    const { result } = renderHook(() => useGoalLoopNavState(undefined))
    await act(async () => {})
    expect(result.current).toBeUndefined()
    expect(api.readGoalLoop).not.toHaveBeenCalled()
  })
})
