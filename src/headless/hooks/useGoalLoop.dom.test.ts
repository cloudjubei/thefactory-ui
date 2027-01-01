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
  saveGoalLoopAgents: vi.fn(),
  signOffGoalLoop: vi.fn(),
  startGoalLoop: vi.fn(),
  stopGoalLoop: vi.fn(),
  tryGoalLoopAgentAgain: vi.fn(),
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
/** One connection to a backend, as a person's session has it. */
const session = vi.hoisted(() => ({ ws: {} }))
const configs = vi.hoisted(() => ({
  activeRunnerKind: 'api' as 'api' | 'cli',
  activeAgentRunCliModel: null as Record<string, string> | null,
  activeAgentRunApiEffort: null as string | null,
  activeAgentRunConfig: null as { id: string } | null,
  configs: [
    { id: 'config-1', provider: 'anthropic', model: 'opus' },
    { id: 'config-2', provider: 'openai', model: 'gpt-5' },
  ],
  setActiveAgentRun: vi.fn(),
}))
const clis = vi.hoisted(() => ({
  enabledClis: ['codex', 'cursor-agent'],
  activeCli: 'codex',
  activeCliCredentialId: 'login-2',
  cachesByCli: {
    codex: [
      { id: 'login-1', name: 'Main login' },
      { id: 'login-2', name: 'Second login' },
    ],
    'cursor-agent': [{ id: 'login-3', name: 'Cursor login' }],
  },
  defaultModel: { codex: 'gpt-5', 'cursor-agent': 'composer' },
  probeModels: vi.fn(),
  cachedLiveModels: vi.fn(),
}))
vi.mock('../api/goalLoopApi', () => api)
vi.mock('../contexts/LLMConfigsContext', () => ({ useLLMConfigs: () => configs }))
vi.mock('../contexts/CliConfigsContext', () => ({ useCliConfigs: () => clis }))
vi.mock('../api/ApiContext', () => ({ useApi: () => ({ ws: session.ws, client: 'web' }) }))
vi.mock('../api/AuthContext', () => ({ useAuth: () => ({ token: 't' }) }))

import { chatChipCliSelection } from '../utils/modelChip'
import { goalAgentDraftsOf } from '../utils/goalLoopAgents'
import { GOAL_LOOP_AWAY_MS, GOAL_LOOP_LOOK_AFTER_MS } from '../utils/goalLoopViewConstants'
import {
  GOAL_LIVE,
  GOAL_NOW,
  goalAgent,
  goalAnswer,
  goalLoop,
  goalLoopAtSignOff,
  goalLoopAtWork,
  goalLoopPaused,
} from '../utils/testUtils/goalLoopFakes'
import type { LaunchModelChipSlot } from '../utils/launchAgentPickTypes'
import type { UseGoalAgentList } from './useGoalAgentList'
import { useGoalLoop } from './useGoalLoop'
import { useGoalLoopNavState, useGoalRoundLine, useGoalRoundPause } from './useGoalLoopNavState'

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
  session.ws = { ...ws }
  clis.probeModels.mockReset().mockResolvedValue({ models: [], efforts: [] })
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
      result.current.start.agents.rows[0]!.chip.onPickCli('codex', undefined, 'gpt-5')
    })
    expect(result.current.start).toMatchObject({ budget: '$1,250.50', canStart: true })
    api.startGoalLoop.mockResolvedValue(goalAnswer(goalLoopAtWork()))
    await act(async () => void (await result.current.start.go()))
    expect(api.startGoalLoop).toHaveBeenCalledWith({
      projectId: 'shop',
      goalId: 'goal-2',
      spendCapUsd: 1250.5,
      agents: [{ runner: 'cli', cliTool: 'codex', cliModel: 'gpt-5' }],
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
      pick(result.current.start.agents.rows[0]!.chip)
    })
    const chip = result.current.start.agents.rows[0]!.chip
    await act(async () => void (await result.current.start.go()))
    const [agent] = api.startGoalLoop.mock.calls.at(-1)![0].agents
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
    ['the API itself', (slot: LaunchModelChipSlot) => slot.onPickApi(), { effort: 'low' }],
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
    expect(result.current.start.agents.rows[0]!.chip).toMatchObject({ api: true })
    Object.assign(configs, { activeRunnerKind: 'cli', activeAgentRunCliModel: CLAUDE })
    rerender()
    expect(result.current.start.agents.rows[0]!.chip).toMatchObject({
      api: false,
      cli: 'claude-code',
    })
    act(() => result.current.start.agents.rows[0]!.chip.onPick('sonnet'))
    Object.assign(configs, { activeRunnerKind: 'api' })
    rerender()
    expect(result.current.start.agents.rows[0]!.chip).toMatchObject({
      cli: 'claude-code',
      model: 'sonnet',
    })
  })
})

describe('the agents a loop starts on', () => {
  it('are one until the person adds another, each with a login of its own, sent in their order', async () => {
    const { result } = await opened(goalAnswer())
    const agents = () => result.current.start.agents
    expect(agents()).toMatchObject({ hint: 'It takes over when the first cannot work.' })
    expect(agents()).not.toHaveProperty('rule')
    act(() => result.current.start.setBudget('250'))
    act(() => agents().add())
    act(() => agents().add())
    expect(agents().rows.map(({ name, more }) => [name, more])).toEqual([
      ['API', undefined],
      ['Codex · gpt-5', 'Main login'],
      ['Cursor · composer', undefined],
    ])
    expect(agents().rule).toBe('Each round goes to the first that can work.')
    act(() => agents().rows[1]!.chip.login!.onPick('login-2'))
    act(() => agents().choose('new-2', 'up'))
    act(() => agents().choose('agent-0', 'remove'))
    await act(async () => void (await result.current.start.go()))
    expect(api.startGoalLoop.mock.calls[0]![0].agents).toEqual([
      { runner: 'cli', cliTool: 'cursor-agent', cliModel: 'composer', cliCredentialId: 'login-3' },
      { runner: 'cli', cliTool: 'codex', cliModel: 'gpt-5', cliCredentialId: 'login-2' },
    ])
  })

  it('start with the limit that is typed and not set yet, and not with one that cannot be', async () => {
    const { result } = await opened(goalAnswer())
    const start = () => result.current.start
    act(() => start().setBudget('250'))
    act(() => start().agents.add())
    act(() => start().agents.choose('agent-0', 'limit'))
    expect(start().canStart).toBe(true)
    act(() => start().agents.number!.type('0'))
    expect(start().canStart).toBe(false)
    act(() => start().agents.number!.type('60'))
    expect(start().canStart).toBe(true)
    await act(async () => void (await start().go()))
    expect(api.startGoalLoop.mock.calls[0]![0].agents).toMatchObject([
      { runner: 'api', spendCapUsd: 60 },
      { cliTool: 'codex' },
    ])
  })

  it('open the chooser of the one just added as it is first drawn, and not again', async () => {
    api.readGoalLoop.mockResolvedValue(goalAnswer())
    const drawn: (true | undefined)[] = []
    const { result } = renderHook(() => {
      const loop = useGoalLoop('shop', { now })
      const [, added] = loop.start.agents.rows
      if (added) drawn.push(added.chip.startsOpen)
      return loop
    })
    await act(async () => {})
    act(() => result.current.start.agents.add())
    expect([drawn[0], drawn.at(-1)]).toEqual([true, undefined])
  })

  it('take an API model of their own, and never change the one the person’s runs use', async () => {
    const { result } = await opened(goalAnswer())
    const chip = () => result.current.start.agents.rows[0]!.chip
    expect(chip().apiModel?.picked).toBe('config-1')
    act(() => chip().apiModel!.onPick('config-2'))
    expect(chip().apiModel?.picked).toBe('config-2')
    act(() => result.current.start.setBudget('250'))
    await act(async () => void (await result.current.start.go()))
    expect(api.startGoalLoop.mock.calls[0]![0].agents).toEqual([
      { runner: 'api', llmConfigId: 'config-2', llmModel: 'gpt-5' },
    ])
    expect(configs.setActiveAgentRun).not.toHaveBeenCalled()
  })

  it('are not started on a budget of nothing, nor with an agent that is marked', async () => {
    const { result } = await opened(goalAnswer())
    act(() => result.current.start.setBudget('0'))
    expect(result.current.start).toMatchObject({
      canStart: false,
      budgetHint: 'Type an amount above $0.',
    })
    act(() => result.current.start.setBudget('1'))
    expect(result.current.start.canStart).toBe(true)
    expect(result.current.start).not.toHaveProperty('budgetHint')
    act(() => result.current.start.agents.add())
    act(() => result.current.start.agents.rows[1]!.chip.onPickApi())
    expect(result.current.start.canStart).toBe(false)
    await act(async () => void (await result.current.start.go()))
    expect(api.startGoalLoop).not.toHaveBeenCalled()
  })

  it('say at the refused one why, until something is changed', async () => {
    const { result } = await opened(goalAnswer())
    act(() => result.current.start.setBudget('250'))
    act(() => result.current.start.agents.add())
    const data = { error: 'Agent 2 of the list: Pick a named model.', agentAt: 1 }
    api.startGoalLoop.mockRejectedValue(
      Object.assign(new Error('x'), { isAxiosError: true, response: { status: 400, data } }),
    )
    await act(async () => void (await result.current.start.go()))
    const trouble = () => result.current.start.agents.rows.map((row) => row.trouble?.text)
    expect(trouble()).toEqual([undefined, 'Pick a named model.'])
    expect(result.current).toMatchObject({ error: null, start: { canStart: false } })
    act(() => result.current.start.agents.rows[1]!.chip.onPick('mini'))
    expect(trouble()).toEqual([undefined, undefined])
    expect(result.current.start.canStart).toBe(true)
  })
})

describe('the agents of a loop', () => {
  const away = { why: 'its plan is used up for now', failure: 'quota-exceeded' as const }
  const LIST = [
    goalAgent({ cli: 'antigravity', model: 'gemini', away }),
    goalAgent({ authCredentialId: 'login-2', spentUsd: 44 }),
  ]
  const [AGY, CODEX] = goalAgentDraftsOf(LIST).map(({ id }) => id) as [string, string]
  const atWork = () =>
    goalAnswer(goalLoopAtWork({ agents: LIST, live: { ...GOAL_LIVE, agentAt: 1 } }))
  const refused = (error: string, more = {}) =>
    Object.assign(new Error('x'), {
      isAxiosError: true,
      response: { status: 409, data: { error, ...more } },
    })

  it('stand in the header’s line, which opens the list over the page', async () => {
    const { result } = await opened(atWork())
    const agents = () => result.current.agents!
    expect(agents().line.agents.map(({ standing }) => standing)).toEqual(['away', 'now'])
    expect(agents().isOpen).toBe(false)
    act(() => agents().open())
    expect(agents().isOpen).toBe(true)
    expect(result.current.panel).toBeUndefined()
    act(() => result.current.openRound(1))
    expect(agents().isOpen).toBe(false)
    act(() => agents().open())
    act(() => agents().close())
    expect(agents().isOpen).toBe(false)
  })

  it('are not there without a loop, nor while a new one is put together', async () => {
    expect((await opened(goalAnswer())).result.current.agents).toBeUndefined()
    const { result } = await opened(goalAnswer(goalLoop({ state: 'stopped' })))
    expect(result.current.agents).toBeDefined()
    act(() => result.current.chooseNew())
    expect(result.current.agents).toBeUndefined()
  })

  it('are changed and saved from the panel, and the changes outlive its closing', async () => {
    const { result } = await opened(atWork())
    const agents = () => result.current.agents!
    act(() => agents().open())
    act(() => agents().list.move(CODEX, 0))
    act(() => agents().close())
    expect(agents().line.unsaved).toBe('Not saved')
    expect(agents().line.agents[0]?.name).toBe('Antigravity')
    act(() => agents().open())
    expect(agents().list.rows.map(({ id }) => id)).toEqual([CODEX, AGY])
    expect(agents().foot).toMatchObject({ state: 'unsaved', canSave: true })
    api.saveGoalLoopAgents.mockResolvedValue(
      goalAnswer(goalLoopAtWork({ agents: [...LIST].reverse() })),
    )
    await act(async () => void (await agents().save()))
    expect(agents().foot?.state).toBe('saved')
    expect(agents().line).not.toHaveProperty('unsaved')
    expect(agents().line.agents[0]?.name).toBe('Codex')
    act(() => agents().close())
    expect(agents()).not.toHaveProperty('foot')
  })

  it('keep a chooser’s picks to themselves, and it says from which round they count', async () => {
    const { result } = await opened(atWork())
    const [, codex] = result.current.agents!.list.rows
    expect(codex!.chip).toMatchObject({
      api: false,
      cli: 'codex',
      login: { picked: 'login-2' },
      note: 'Counts from round 6 on.',
    })
    expect(codex!.more).toContain('Second login')
    act(() => codex!.chip.apiModel!.onPick('config-2'))
    expect(result.current.agents!.list.rows[1]).toMatchObject({ name: 'API · gpt-5' })
    expect(configs.setActiveAgentRun).not.toHaveBeenCalled()
  })

  it('have a limit and turns typed in their row', async () => {
    const { result } = await opened(atWork())
    const list = () => result.current.agents!.list
    act(() => list().choose(CODEX, 'limit'))
    expect(list().number).toMatchObject({ id: CODEX, kind: 'limit', text: '', canSet: false })
    act(() => list().number!.type('0'))
    act(() => list().number!.set())
    expect(list().number).toMatchObject({ isBad: true })
    act(() => list().number!.type('120'))
    act(() => list().number!.set())
    expect(list()).not.toHaveProperty('number')
    expect(list().rows[1]!.money).toMatchObject({ lead: '$44.00', text: 'of $120' })
    act(() => list().choose(CODEX, 'turns'))
    expect(list().number!.text).toBe('50')
    act(() => list().number!.type('90'))
    act(() => list().number!.set())
    expect(list().rows[1]!.more).toContain('at most 90 turns per step')
    act(() => list().choose(CODEX, 'limit'))
    act(() => list().number!.clear())
    expect(list().rows[1]!.money).toMatchObject({ hasLimit: false })
  })

  it('take the limit of the other agent on their login with one press', async () => {
    const codex = LIST[1]!
    const both = [
      { ...codex, spendCapUsd: 100 },
      { ...codex, model: 'mini', spendCapUsd: 100 },
    ]
    const mini = goalAgentDraftsOf(both)[1]!.id
    const { result } = await opened(goalAnswer(goalLoopAtWork({ agents: both })))
    const list = () => result.current.agents!.list
    act(() => list().choose(mini, 'limit'))
    act(() => list().number!.clear())
    expect(list().rows[1]!.trouble?.use?.label).toBe('Use $100 here too')
    expect(result.current.agents!.foot?.canSave).toBe(false)
    act(() => list().takeLimit(mini))
    expect(list().rows[1]).not.toHaveProperty('trouble')
  })

  const typedAt = (id: string, text: string, list: () => UseGoalAgentList) => {
    act(() => list().choose(id, 'limit'))
    act(() => list().number!.type(text))
  }

  it('keep a number being typed at its own agent when the list changes its order', async () => {
    const { result } = await opened(atWork())
    const agents = () => result.current.agents!
    typedAt(CODEX, '150', () => agents().list)
    act(() => socket.update?.(goalAnswer(goalLoopAtWork({ agents: [...LIST].reverse() }))))
    expect(agents().list.rows.map(({ id }) => id)).toEqual([CODEX, AGY])
    expect(agents().list.number).toMatchObject({ id: CODEX, text: '150' })
    act(() => agents().list.number!.set())
    expect(agents().list.rows.map(({ money }) => money?.text)).toEqual(['of $150', 'No limit'])
  })

  it('are saved with the limit that is typed and not set yet', async () => {
    const { result } = await opened(atWork())
    const agents = () => result.current.agents!
    api.saveGoalLoopAgents.mockResolvedValue(atWork())
    act(() => agents().list.move(CODEX, 0))
    typedAt(CODEX, '0', () => agents().list)
    expect(agents().foot).toMatchObject({ canSave: false, text: 'Fix the marked agent first.' })
    await act(async () => void (await agents().save()))
    expect(api.saveGoalLoopAgents).not.toHaveBeenCalled()
    act(() => agents().list.number!.type('150'))
    expect(agents().foot?.canSave).toBe(true)
    await act(async () => void (await agents().save()))
    expect(api.saveGoalLoopAgents.mock.calls[0]![1].agents).toMatchObject([
      { cliTool: 'codex', spendCapUsd: 150 },
      { cliTool: 'antigravity' },
    ])
    expect(agents().list).not.toHaveProperty('number')
  })

  it('keep a typed limit when another agent is changed, added or moved meanwhile', async () => {
    const { result } = await opened(atWork())
    const list = () => result.current.agents!.list
    typedAt(CODEX, '150', list)
    act(() => list().choose(AGY, 'turns'))
    expect(list().number).toMatchObject({ id: AGY, kind: 'turns' })
    expect(list().rows[1]!.money).toMatchObject({ text: 'of $150' })
    typedAt(CODEX, '160', list)
    act(() => list().choose(CODEX, 'up'))
    expect(list().number).toMatchObject({ id: CODEX, text: '160' })
    act(() => list().add())
    expect(list().rows).toHaveLength(3)
    expect(list().rows[0]!.money).toMatchObject({ text: 'of $160' })
  })

  it('that are not saved are still there after the tab was left, with what was filled in for a start', async () => {
    const { result, unmount } = await opened(atWork())
    act(() => result.current.agents!.list.move(CODEX, 0))
    unmount()
    const again = await opened(atWork())
    expect(again.result.current.agents!.line.unsaved).toBe('Not saved')
    expect(again.result.current.agents!.list.rows.map(({ id }) => id)).toEqual([CODEX, AGY])
    again.unmount()
    session.ws = { ...ws }
    const start = await opened(goalAnswer())
    act(() => start.result.current.start.setBudget('250'))
    act(() => start.result.current.start.agents.add())
    start.unmount()
    const { start: kept } = (await opened(goalAnswer())).result.current
    expect(kept).toMatchObject({ budget: '250', canStart: true })
    expect(kept.agents.rows).toHaveLength(2)
  })

  it('are named as their chips name them, in the line, the list and its end', async () => {
    clis.probeModels.mockResolvedValue({
      models: [{ id: 'gpt-5', label: 'GPT-5 Codex — account default' }],
      efforts: [],
    })
    const { result } = await opened(atWork())
    const agents = () => result.current.agents!
    act(() => agents().list.move(CODEX, 0))
    expect(agents().list.rows[0]!.menuLabel).toBe('More for Codex · GPT-5 Codex')
    expect(agents().foot?.text).toContain('stays with Codex · GPT-5 Codex as long as')
    expect(agents().line.agents[1]?.title).toContain('Codex · GPT-5 Codex')
    expect(result.current.dashboard?.header.agent.model).toBe('GPT-5 Codex')
  })

  it('are tried again from their menu on the saved list, with the changes left alone', async () => {
    const { result } = await opened(atWork())
    const agents = () => result.current.agents!
    act(() => agents().list.move(CODEX, 0))
    api.tryGoalLoopAgentAgain.mockRejectedValue(refused('It cannot be tried now.'))
    await act(async () => agents().list.choose(AGY, 'try-again'))
    expect(api.tryGoalLoopAgentAgain.mock.calls[0]![1]).toMatchObject({ agentAt: 0 })
    expect(agents().list.rows.map(({ id, trouble }) => [id, trouble?.text])).toEqual([
      [CODEX, undefined],
      [AGY, 'It cannot be tried now.'],
    ])
    expect(agents().foot).toMatchObject({ state: 'unsaved', canSave: true })
  })

  it('say that the list was changed elsewhere, and keep the person’s own', async () => {
    const { result } = await opened(atWork())
    const agents = () => result.current.agents!
    act(() => agents().list.move(CODEX, 0))
    act(() => socket.update?.(goalAnswer(goalLoopAtWork({ agents: [LIST[1]!] }))))
    expect(agents().list.rows).toHaveLength(2)
    expect(agents().foot?.text).toBe(
      'The list was changed elsewhere meanwhile. Save puts yours in its place.',
    )
    act(() => agents().undo())
    expect(agents().list.rows).toHaveLength(1)
    expect(agents()).not.toHaveProperty('foot')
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

describe('useGoalRoundPause', () => {
  const goalRound = { goalId: 'g', goalVersion: 1, goalHash: 'h', loopId: 'loop-1', round: 5 }
  const line = async (run: Parameters<typeof useGoalRoundPause>[0]) => {
    const { result } = renderHook(() => useGoalRoundPause(run))
    await act(async () => {})
    return result.current
  }

  it('says of the run of a paused round that it stands still, and nothing of any other run', async () => {
    api.readGoalLoop.mockResolvedValue(goalAnswer(goalLoopPaused()))
    const run = { id: 'run-5', projectId: 'shop', status: 'cancelled', goalRound } as const
    expect(await line(run)).toBe(
      'Round 5 is paused at Review. It goes on from there once you add budget.',
    )
    expect(await line({ ...run, id: 'run-4' })).toBeUndefined()
    expect(await line({ ...run, status: 'running' })).toBeUndefined()
  })

  it('reads no loop for a run that is no round', async () => {
    expect(await line({ id: 'run-5', projectId: 'elsewhere', status: 'cancelled' })).toBeUndefined()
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
