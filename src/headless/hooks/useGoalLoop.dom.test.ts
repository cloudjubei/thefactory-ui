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
const configs = vi.hoisted(() => ({
  activeRunnerKind: 'api' as 'api' | 'cli',
  activeAgentRunCliModel: null as Record<string, string> | null,
  activeAgentRunApiEffort: null as string | null,
  activeAgentRunConfig: null as { id: string } | null,
}))
vi.mock('../api/goalLoopApi', () => api)
vi.mock('../contexts/LLMConfigsContext', () => ({ useLLMConfigs: () => configs }))
vi.mock('../api/ApiContext', () => ({ useApi: () => ({ ws, client: 'web' }) }))
vi.mock('../api/AuthContext', () => ({ useAuth: () => ({ token: 't' }) }))

import { chatChipCliSelection } from '../utils/modelChip'
import { GOAL_LOOP_AWAY_MS, GOAL_LOOP_LOOK_AFTER_MS } from '../utils/goalLoopViewConstants'
import {
  GOAL_NOW,
  goalAnswer,
  goalLoop,
  goalLoopAtSignOff,
  goalLoopAtWork,
} from '../utils/testUtils/goalLoopFakes'
import type { LaunchModelChipSlot } from '../utils/launchAgentPickTypes'
import { useGoalLoop } from './useGoalLoop'
import { useGoalLoopNavState, useGoalRoundLine } from './useGoalLoopNavState'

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
  Object.assign(configs, {
    activeRunnerKind: 'api',
    activeAgentRunCliModel: null,
    activeAgentRunApiEffort: null,
    activeAgentRunConfig: { id: 'config-1' },
  })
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

  it('keeps what it shows when the socket sends an event without an answer', async () => {
    const { result } = await opened(goalAnswer(goalLoopAtWork()))
    expect(() => act(() => socket.update?.(undefined))).not.toThrow()
    expect(result.current.dashboard?.header.tone.label).toBe('Working')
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
    expect(result.current.dashboard?.header.tone.label).toBe('Working')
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

  it.each(['reached', 'stopped', 'ended'] as const)(
    'offers a way back from a new loop’s start to one that is %s',
    async (state) => {
      const { result } = await opened(goalAnswer(goalLoop({ state })))
      expect(result.current.start.back).toBeUndefined()
      act(() => result.current.chooseNew())
      expect(result.current.dashboard).toBeUndefined()
      act(() => result.current.start.back?.())
      expect(result.current.dashboard).toBeDefined()
    },
  )

  it('offers no way back where there is no loop', async () => {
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

describe('the agent a loop starts on', () => {
  const CLAUDE = { cli: 'claude-code', modelId: 'opus', credentialId: 'login-1', effort: 'high' }

  /** The side, CLI and model the app's chip shows for a slot, in a project whose chat runs on another CLI. */
  const onChip = ({ cli, model, api: overrideApi }: LaunchModelChipSlot) => {
    const { useCli, selectedCli, selectedCliModelId } = chatChipCliSelection({
      cliRunner: { tool: 'cursor-agent', model: 'auto' },
      activeCli: 'cursor-agent',
      activeCliCredentialId: null,
      defaultModel: {},
      overrideApi,
      ...(cli === undefined ? {} : { overrideCli: cli }),
      ...(model === undefined ? {} : { overrideModel: model }),
    })
    return useCli
      ? { runner: 'cli', cliTool: selectedCli, cliModel: selectedCliModelId }
      : { runner: 'api' }
  }

  async function startedWith(pick: (slot: LaunchModelChipSlot) => void) {
    const { result } = await opened(goalAnswer())
    act(() => {
      result.current.start.setBudget('250')
      pick(result.current.start.modelChip)
    })
    const chip = result.current.start.modelChip
    await act(async () => void (await result.current.start.go()))
    const { projectId, goalId, spendCapUsd, decidedVia, ...agent } =
      api.startGoalLoop.mock.calls.at(-1)![0]
    return { chip: { ...onChip(chip), effort: chip.effort }, agent }
  }

  it.each([
    ['nothing', () => {}, { cliModel: 'opus', cliCredentialId: 'login-1', effort: 'high' }],
    [
      'only a model',
      (slot: LaunchModelChipSlot) => slot.onPick('sonnet'),
      { cliModel: 'sonnet', cliCredentialId: 'login-1', effort: 'high' },
    ],
    [
      'only an effort',
      (slot: LaunchModelChipSlot) => slot.onPickEffort('max'),
      { cliModel: 'opus', cliCredentialId: 'login-1', effort: 'max' },
    ],
    [
      'the model’s own effort',
      (slot: LaunchModelChipSlot) => slot.onPickEffort(undefined),
      { cliModel: 'opus', cliCredentialId: 'login-1' },
    ],
  ])('is the person’s CLI the chip shows, with %s picked', async (_shape, pick, named) => {
    Object.assign(configs, { activeRunnerKind: 'cli', activeAgentRunCliModel: CLAUDE })
    const { chip, agent } = await startedWith(pick)
    expect(agent).toEqual({ runner: 'cli', cliTool: 'claude-code', ...named })
    expect(agent).toMatchObject(JSON.parse(JSON.stringify(chip)))
    expect(chip.effort).toBe(agent.effort)
  })

  it.each([
    ['nothing', () => {}, { effort: 'low' }],
    ['only an effort', (slot: LaunchModelChipSlot) => slot.onPickEffort('max'), { effort: 'max' }],
    ['the API itself', (slot: LaunchModelChipSlot) => slot.onPickApi(), {}],
  ])('is the API and its model, with %s picked', async (_shape, pick, named) => {
    Object.assign(configs, { activeAgentRunApiEffort: 'low', activeAgentRunCliModel: CLAUDE })
    const { chip, agent } = await startedWith(pick)
    expect(agent).toEqual({ runner: 'api', llmConfigId: 'config-1', ...named })
    expect(chip).toEqual({ runner: 'api', effort: agent.effort })
  })

  it('is the other side once the person picks it', async () => {
    Object.assign(configs, { activeRunnerKind: 'cli', activeAgentRunCliModel: CLAUDE })
    const toApi = await startedWith((slot) => slot.onPickApi())
    expect(toApi.agent).toEqual({ runner: 'api', llmConfigId: 'config-1' })
    expect(toApi.chip.runner).toBe('api')
    cleanup()
    const toCodex = await startedWith((slot) => slot.onPickCli('codex', 'login-2', 'gpt-5'))
    const codex = { runner: 'cli', cliTool: 'codex', cliModel: 'gpt-5' }
    expect(toCodex.agent).toEqual({ ...codex, cliCredentialId: 'login-2' })
    expect(toCodex.chip).toMatchObject(codex)
  })

  it('is never the API where the person’s runs work on a CLI and none is chosen', async () => {
    Object.assign(configs, { activeRunnerKind: 'cli' })
    expect((await startedWith(() => {})).agent).toEqual({ runner: 'cli' })
  })

  it('follows the person’s own agent until they pick', async () => {
    const { result, rerender } = await opened(goalAnswer())
    expect(result.current.start.modelChip).toMatchObject({ api: true })
    Object.assign(configs, { activeRunnerKind: 'cli', activeAgentRunCliModel: CLAUDE })
    rerender()
    expect(result.current.start.modelChip).toMatchObject({ api: false, cli: 'claude-code' })
    act(() => result.current.start.modelChip.onPick('sonnet'))
    Object.assign(configs, { activeRunnerKind: 'api' })
    rerender()
    expect(result.current.start.modelChip).toMatchObject({ cli: 'claude-code', model: 'sonnet' })
  })
})

describe('a phone’s page while its app is in the background', () => {
  const looked = (at: number) => goalAnswer(goalLoopAtWork({ look: { at, value: 15 } }))

  async function openedOnPhone() {
    let clock = GOAL_NOW
    api.readGoalLoop.mockResolvedValue(goalAnswer(goalLoopAtWork()))
    const hook = renderHook(({ inFront }) => useGoalLoop('shop', { now: () => clock, inFront }), {
      initialProps: { inFront: true },
    })
    await act(async () => {})
    api.lookAtGoalLoop.mockImplementation(async () => looked(clock))
    await act(async () => vi.advanceTimersByTime(GOAL_LOOP_LOOK_AFTER_MS))
    expect(api.lookAtGoalLoop).toHaveBeenCalledTimes(1)
    return {
      ...hook,
      leave: () => act(async () => hook.rerender({ inFront: false })),
      back: async (after: number) => {
        clock += after
        await act(async () => hook.rerender({ inFront: true }))
      },
    }
  }

  it('notes the look on leaving, and opens anew after a while', async () => {
    const { result, leave, back } = await openedOnPhone()
    expect(result.current.dashboard?.since?.rounds).toBe('2 rounds')
    await leave()
    await act(async () => vi.advanceTimersByTime(GOAL_LOOP_LOOK_AFTER_MS))
    expect(api.lookAtGoalLoop).toHaveBeenCalledTimes(2)
    api.readGoalLoop.mockResolvedValue(looked(GOAL_NOW))
    await back(GOAL_LOOP_AWAY_MS)
    expect(result.current.dashboard?.since?.rounds).toBe('0 rounds')
    await act(async () => vi.advanceTimersByTime(GOAL_LOOP_LOOK_AFTER_MS))
    expect(api.lookAtGoalLoop).toHaveBeenCalledTimes(3)
  })

  it('stays as it was after a moment away', async () => {
    const { result, leave, back } = await openedOnPhone()
    await leave()
    api.readGoalLoop.mockClear()
    await back(GOAL_LOOP_AWAY_MS - 1)
    expect(api.readGoalLoop).not.toHaveBeenCalled()
    expect(result.current.dashboard?.since?.rounds).toBe('2 rounds')
  })
})

describe('useGoalRoundLine', () => {
  const goalRound = { goalId: 'g', goalVersion: 1, goalHash: 'h', loopId: 'loop-1', round: 5 }
  const line = async (run: Parameters<typeof useGoalRoundLine>[0]) => {
    const { result } = renderHook(() => useGoalRoundLine(run))
    await act(async () => {})
    return result.current
  }

  it('says of the round at work what its loop says, and nothing of any other run', async () => {
    const steps = [{ name: 'Build', state: 'now' }] as const
    const work = { at: 'round', round: 5, steps: [...steps] } as const
    api.readGoalLoop.mockResolvedValue(
      goalAnswer(goalLoopAtWork({ work: { ...work, steps: [...steps] } })),
    )
    const run = { id: 'run-5', projectId: 'shop', status: 'running', goalRound } as const
    expect(await line(run)).toBe('Round 5: Build')
    expect(await line({ ...run, id: 'run-4' })).toBeUndefined()
    expect(await line({ ...run, status: 'succeeded' })).toBeUndefined()
  })

  it('reads no loop for a run that is no round', async () => {
    expect(await line({ id: 'run-5', projectId: 'elsewhere', status: 'running' })).toBeUndefined()
    expect(api.readGoalLoop).not.toHaveBeenCalled()
  })
})

describe('useGoalLoopNavState', () => {
  it('follows the project’s loop, and no other project’s', async () => {
    api.readGoalLoop.mockResolvedValue(goalAnswer(goalLoopAtWork()))
    const { result } = renderHook(() => useGoalLoopNavState('shop'))
    await act(async () => {})
    expect(result.current?.state).toBe('working')
    act(() => socket.update?.({ ...goalAnswer(), projectId: 'other' }))
    expect(result.current?.state).toBe('working')
    act(() => socket.update?.(goalAnswer(goalLoopAtSignOff())))
    expect(result.current?.state).toBe('needs')
  })

  it('reads nothing without a project', async () => {
    const { result } = renderHook(() => useGoalLoopNavState(undefined))
    await act(async () => {})
    expect(result.current).toBeUndefined()
    expect(api.readGoalLoop).not.toHaveBeenCalled()
  })
})
