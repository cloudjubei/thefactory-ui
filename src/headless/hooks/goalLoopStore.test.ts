import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { GoalLoopAnswer, GoalLoopView } from 'thefactory-tools/types'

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
vi.mock('../api/goalLoopApi', () => api)

import { goalAgentDraftsOf, movedGoalAgent } from '../utils/goalLoopAgents'
import type { GoalAgentDraft } from '../utils/goalLoopViewTypes'
import {
  GOAL_API_AGENT,
  GOAL_LIVE,
  GOAL_NOW,
  goalAgent,
  goalAnswer,
  goalLoop,
  goalLoopAtSignOff,
  goalLoopAtWork,
} from '../utils/testUtils/goalLoopFakes'
import { GoalLoopStore, goalLoopStoreFor } from './goalLoopStore'

const VIA = { decidedVia: 'web' }
const AT_WORK = goalAnswer(goalLoopAtWork())
const AT_SIGN_OFF = goalAnswer(goalLoopAtSignOff())
const STOPPED = goalAnswer(goalLoop({ state: 'stopped', line: 'Stopped by you' }))
const OVER = ['reached', 'stopped', 'ended'] as const
const ONE = [{ id: 'agent-0', runner: 'api' as const }]
const EMPTY_DIFF = { baseRef: '', headRef: '', files: [], insertions: 0, deletions: 0 }

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((done, fail) => {
    resolve = done
    reject = fail
  })
  return { promise, resolve, reject }
}

async function storeOf(answer: GoalLoopAnswer) {
  api.readGoalLoop.mockResolvedValue(answer)
  const store = new GoalLoopStore(
    'shop',
    () => 'web',
    () => GOAL_NOW,
  )
  await store.refresh()
  return store
}

const stateOf = (store: GoalLoopStore) => store.shownLoop()?.state

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset()
})

describe('reading', () => {
  it('holds the answer, and says why there is none', async () => {
    const store = await storeOf(AT_WORK)
    expect(store.getState()).toMatchObject({ loaded: true, error: null, answer: AT_WORK })
    api.readGoalLoop.mockRejectedValue(new Error('down'))
    await store.refresh()
    expect(store.getState()).toMatchObject({ error: 'down', answer: AT_WORK })
  })

  it('drops a read that an answer from the socket overtook, and one of another project', async () => {
    const slow = deferred<GoalLoopAnswer>()
    api.readGoalLoop.mockReturnValue(slow.promise)
    const store = new GoalLoopStore('shop', () => 'web')
    const reading = store.refresh()
    store.onAnswer(AT_SIGN_OFF)
    store.onAnswer({ ...AT_WORK, projectId: 'other' })
    slow.resolve(AT_WORK)
    await reading
    expect(stateOf(store)).toBe('needs')
  })
})

describe('an error', () => {
  it('of a read ends with the next answer, one of a refused action only when it is put away', async () => {
    const store = await storeOf(AT_WORK)
    api.readGoalLoop.mockRejectedValue(new Error('down'))
    await store.refresh()
    store.onAnswer(AT_WORK)
    expect(store.getState().error).toBeNull()

    api.stopGoalLoop.mockRejectedValue(new Error('no'))
    store.requestStop()
    await store.confirmStop()
    await store.refresh()
    expect(store.getState().error).toBe('no')
    api.readGoalLoop.mockResolvedValue(AT_WORK)
    await store.refresh()
    store.onAnswer(AT_WORK)
    expect(store.getState().error).toBe('no')
    store.dismissError()
    expect(store.getState().error).toBeNull()
  })

  it('of a first read gives way to reading again, which shows at once', async () => {
    api.readGoalLoop.mockRejectedValue(new Error('down'))
    const store = new GoalLoopStore('shop', () => 'web')
    await store.refresh()
    expect(store.getState()).toMatchObject({ loaded: true, error: 'down' })
    api.readGoalLoop.mockResolvedValue(AT_WORK)
    const reading = store.readAgain()
    expect(store.getState()).toMatchObject({ loaded: false, error: null })
    await reading
    expect(store.getState()).toMatchObject({ loaded: true, error: null, answer: AT_WORK })
  })
})

describe('the look it counts from', () => {
  const lookedAt = (at: number, over: Partial<GoalLoopView> = {}) =>
    goalAnswer(goalLoopAtWork({ look: { at, value: 15 }, ...over }))

  it('is the record’s own again when the person comes back after a while', async () => {
    const store = await storeOf(AT_WORK)
    api.lookAtGoalLoop.mockResolvedValue(lookedAt(GOAL_NOW))
    await store.noteLooked()
    api.readGoalLoop.mockResolvedValue(lookedAt(GOAL_NOW + 5))
    await store.openAgain()
    expect(store.getState().look?.at).toBe(GOAL_NOW + 5)
    store.onAnswer(lookedAt(GOAL_NOW + 9))
    expect(store.getState().look?.at).toBe(GOAL_NOW + 5)
  })

  it('is not noted anew before the record’s was read', async () => {
    const store = await storeOf(AT_WORK)
    const slow = deferred<GoalLoopAnswer>()
    api.readGoalLoop.mockReturnValue(slow.promise)
    const opening = store.openAgain()
    await store.noteLooked()
    expect(api.lookAtGoalLoop).not.toHaveBeenCalled()
    slow.resolve(lookedAt(GOAL_NOW))
    await opening
    api.lookAtGoalLoop.mockResolvedValue(lookedAt(GOAL_NOW + 5))
    await store.noteLooked()
    expect(api.lookAtGoalLoop).toHaveBeenCalledTimes(1)
    expect(store.getState().look?.at).toBe(GOAL_NOW)
  })

  it('is the record’s, not that of an answer still on its way from before', async () => {
    const store = await storeOf(AT_WORK)
    const old = deferred<GoalLoopAnswer>()
    api.lookAtGoalLoop.mockReturnValue(old.promise)
    const noting = store.noteLooked()
    const newest = lookedAt(GOAL_NOW + 5, { spentUsd: 99 })
    const reading = deferred<GoalLoopAnswer>()
    api.readGoalLoop.mockReturnValue(reading.promise)
    const opening = store.openAgain()
    old.resolve(lookedAt(GOAL_NOW))
    await noting
    reading.resolve(newest)
    await opening
    expect(store.getState().answer).toBe(newest)
    expect(store.getState().look?.at).toBe(GOAL_NOW + 5)
  })

  it('stays as it was on opening once this look is noted', async () => {
    const store = await storeOf(AT_WORK)
    const before = store.getState().look
    const noted = goalLoopAtWork({ look: { at: GOAL_NOW, value: 15 } })
    api.lookAtGoalLoop.mockResolvedValue(goalAnswer(noted))
    await store.noteLooked()
    expect(api.lookAtGoalLoop).toHaveBeenCalledWith('loop-1')
    expect(store.getState().look).toEqual(before)
    expect(store.shownLoop()!.look!.at).toBe(GOAL_NOW)
  })

  it('is the new loop’s own when another one takes the place', async () => {
    const store = await storeOf(AT_WORK)
    store.onAnswer(goalAnswer(goalLoop({ id: 'loop-2', look: undefined })))
    expect(store.getState().look).toBeUndefined()
  })

  it('is no error when it cannot be noted, and nothing to note without a loop', async () => {
    const store = await storeOf(AT_WORK)
    api.lookAtGoalLoop.mockRejectedValue(new Error('down'))
    await store.noteLooked()
    expect(store.getState().error).toBeNull()
    api.lookAtGoalLoop.mockClear()
    await (await storeOf(goalAnswer())).noteLooked()
    expect(api.lookAtGoalLoop).not.toHaveBeenCalled()
  })
})

describe('stop', () => {
  it('asks first, then shows at once and sends once', async () => {
    const store = await storeOf(AT_WORK)
    expect(await store.confirmStop()).toBe(false)
    expect(api.stopGoalLoop).not.toHaveBeenCalled()
    store.requestStop()
    expect(store.getState().stopAsked).toBe(true)
    store.cancelStop()
    expect(store.getState().stopAsked).toBe(false)

    const answer = deferred<GoalLoopAnswer>()
    api.stopGoalLoop.mockReturnValue(answer.promise)
    store.requestStop()
    const sent = store.confirmStop()
    expect(stateOf(store)).toBe('stopped')
    expect(store.getState().stopAsked).toBe(false)
    answer.resolve(STOPPED)
    expect(await sent).toBe(true)
    expect(api.stopGoalLoop).toHaveBeenCalledExactlyOnceWith('loop-1', VIA)
    expect(store.getState()).toMatchObject({ pending: [], answer: STOPPED })
  })

  it('is taken back with why when it is refused, and the loop is read again', async () => {
    const store = await storeOf(AT_WORK)
    api.stopGoalLoop.mockRejectedValue(new Error('no'))
    api.readGoalLoop.mockResolvedValue(AT_SIGN_OFF)
    store.requestStop()
    expect(await store.confirmStop()).toBe(false)
    expect(store.getState()).toMatchObject({ error: 'no', pending: [] })
    await vi.waitFor(() => expect(stateOf(store)).toBe('needs'))
    expect(store.getState().error).toBe('no')
    store.dismissError()
    expect(store.getState().error).toBeNull()
  })

  it('is not asked of a loop that is over, which can be started again', async () => {
    const store = await storeOf(STOPPED)
    store.requestStop()
    expect(store.getState().stopAsked).toBe(false)
    api.reviveGoalLoop.mockResolvedValue(AT_WORK)
    const sent = store.revive()
    expect(stateOf(store)).toBe('working')
    expect(await sent).toBe(true)
    expect(api.reviveGoalLoop).toHaveBeenCalledWith('loop-1', VIA)
    expect(await store.revive()).toBe(false)
  })
})

describe('the question whether to stop', () => {
  const next = (over: Partial<GoalLoopView> = {}) =>
    goalAnswer(goalLoopAtWork({ id: 'loop-2', ...over }))

  it('goes with the loop it was asked about', async () => {
    const store = await storeOf(AT_WORK)
    store.requestStop()
    store.onAnswer(STOPPED)
    expect(store.getState().stopAsked).toBe(false)
    store.onAnswer(AT_WORK)
    store.onAnswer(next())
    expect(store.getState().stopAsked).toBe(false)
    expect(await store.confirmStop()).toBe(false)
    expect(api.stopGoalLoop).not.toHaveBeenCalled()
  })

  it('is not asked of a loop that took the place of the one at once', async () => {
    const store = await storeOf(AT_WORK)
    store.requestStop()
    store.onAnswer(next())
    expect(store.getState().stopAsked).toBe(false)
  })

  it('stays while its loop only moves on', async () => {
    const store = await storeOf(AT_WORK)
    store.requestStop()
    store.onAnswer(AT_SIGN_OFF)
    store.dismissError()
    expect(store.getState().stopAsked).toBe(true)
  })
})

describe('stop and start again in a row', () => {
  const stopIt = (store: GoalLoopStore) => {
    store.requestStop()
    return store.confirmStop()
  }

  it('show at once, and each is sent only once the one before has settled', async () => {
    const store = await storeOf(AT_WORK)
    const [first, again, second] = [
      deferred<GoalLoopAnswer>(),
      deferred<GoalLoopAnswer>(),
      deferred<GoalLoopAnswer>(),
    ]
    api.stopGoalLoop.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    api.reviveGoalLoop.mockReturnValue(again.promise)
    const stopped = stopIt(store)
    const revived = store.revive()
    expect(stateOf(store)).toBe('working')
    const stoppedAgain = stopIt(store)
    expect(stateOf(store)).toBe('stopped')
    await vi.waitFor(() => expect(api.stopGoalLoop).toHaveBeenCalledTimes(1))
    expect(api.reviveGoalLoop).not.toHaveBeenCalled()
    first.resolve(STOPPED)
    expect(await stopped).toBe(true)
    await vi.waitFor(() => expect(api.reviveGoalLoop).toHaveBeenCalledTimes(1))
    expect(api.stopGoalLoop).toHaveBeenCalledTimes(1)
    again.resolve(AT_WORK)
    expect(await revived).toBe(true)
    await vi.waitFor(() => expect(api.stopGoalLoop).toHaveBeenCalledTimes(2))
    second.resolve(STOPPED)
    expect(await stoppedAgain).toBe(true)
    expect(store.getState()).toMatchObject({ pending: [], error: null, answer: STOPPED })
  })

  it('send no start again when the stop was refused, and leave its reason standing', async () => {
    const store = await storeOf(AT_WORK)
    const answer = deferred<GoalLoopAnswer>()
    api.stopGoalLoop.mockReturnValue(answer.promise)
    const stopped = stopIt(store)
    const revived = store.revive()
    answer.reject(new Error('no'))
    expect(await stopped).toBe(false)
    expect(await revived).toBe(false)
    expect(api.reviveGoalLoop).not.toHaveBeenCalled()
    expect(store.getState()).toMatchObject({ pending: [], error: 'no' })
    expect(stateOf(store)).toBe('working')
  })
})

describe('an answer that crosses an action', () => {
  it('is read again, so that an older one never wins', async () => {
    const store = await storeOf(goalAnswer(goalLoopAtSignOff()))
    for (const ref of store.shownLoop()!.waits!.signOff!.rounds) expect(ref).toBe(3)
    const answer = deferred<GoalLoopAnswer>()
    api.signOffGoalLoop.mockReturnValue(answer.promise)
    const sent = store.reject('Wrong direction')
    store.onAnswer(AT_WORK)
    const newest = goalAnswer(goalLoopAtWork({ spentUsd: 99 }))
    api.readGoalLoop.mockResolvedValue(newest)
    answer.resolve(goalAnswer(goalLoop()))
    await sent
    expect(store.getState().answer).toBe(newest)
  })
})

describe('the sign-off', () => {
  it('approves the commit that was read, only once every change of it has been', async () => {
    const store = await storeOf(AT_SIGN_OFF)
    expect(await store.approve()).toBe(false)
    api.readGoalLoopDiff.mockResolvedValue(EMPTY_DIFF)
    await store.readDiff({ from: 'c1', commit: 'c3' })
    expect(await store.approve()).toBe(false)
    expect(api.signOffGoalLoop).not.toHaveBeenCalled()
    await store.readDiff({ from: 'dev1', commit: 'whole1' })
    api.signOffGoalLoop.mockResolvedValue(AT_WORK)
    const sent = store.approve()
    expect(stateOf(store)).toBe('working')
    expect(await sent).toBe(true)
    expect(api.signOffGoalLoop).toHaveBeenCalledWith('loop-1', {
      choice: 'approve',
      commit: 'whole1',
      ...VIA,
    })
  })

  it('rejects with the person’s words, twice pressed sent once, and only while it waits', async () => {
    const store = await storeOf(AT_SIGN_OFF)
    const answer = deferred<GoalLoopAnswer>()
    api.signOffGoalLoop.mockReturnValue(answer.promise)
    const sent = store.reject('  Wrong direction ')
    expect(await store.reject('Again')).toBe(false)
    answer.resolve(AT_WORK)
    await sent
    expect(api.signOffGoalLoop).toHaveBeenCalledExactlyOnceWith('loop-1', {
      choice: 'reject',
      commit: 'whole1',
      note: 'Wrong direction',
      ...VIA,
    })
    expect(await store.reject('Later')).toBe(false)
  })
})

describe('the changes', () => {
  const ref = { from: 'a', commit: 'b' }

  it('are read once, and again only after a failure', async () => {
    const store = await storeOf(AT_SIGN_OFF)
    api.readGoalLoopDiff.mockRejectedValueOnce(new Error('gone'))
    const first = store.readDiff(ref)
    expect(store.getState().diffs['a..b']).toEqual({ state: 'reading' })
    await store.readDiff(ref)
    await first
    expect(api.readGoalLoopDiff).toHaveBeenCalledTimes(1)
    expect(store.getState().diffs['a..b']).toEqual({ state: 'failed', error: 'gone' })
    api.readGoalLoopDiff.mockResolvedValue(EMPTY_DIFF)
    await store.readDiff(ref)
    await store.readDiff(ref)
    expect(api.readGoalLoopDiff).toHaveBeenCalledTimes(2)
    expect(store.getState().diffs['a..b']).toEqual({ state: 'read', diff: EMPTY_DIFF })
  })
})

describe('the budget, going on and a start', () => {
  it('raises the budget once, shown at once', async () => {
    const waits = { kind: 'budget', text: 'x', since: 0 } as const
    const store = await storeOf(goalAnswer(goalLoop({ state: 'budget', waits })))
    api.raiseGoalLoopBudget.mockResolvedValue(AT_WORK)
    const sent = store.raiseBudget(250)
    expect(store.shownLoop()).toMatchObject({ state: 'working', budgetUsd: 450 })
    expect(await store.raiseBudget(250)).toBe(false)
    await sent
    expect(api.raiseGoalLoopBudget).toHaveBeenCalledExactlyOnceWith('loop-1', {
      byUsd: 250,
      ...VIA,
    })
    expect(await store.raiseBudget(0)).toBe(false)
  })

  it('goes on only from a wait that asks for it', async () => {
    expect(await (await storeOf(AT_SIGN_OFF)).goOn()).toBe(false)
    const waits = { kind: 'host-fault', text: 'x', since: 0 } as const
    const store = await storeOf(goalAnswer(goalLoop({ state: 'needs', waits })))
    api.goOnGoalLoop.mockResolvedValue(AT_WORK)
    const sent = store.goOn()
    expect(stateOf(store)).toBe('working')
    expect(await sent).toBe(true)
    expect(api.goOnGoalLoop).toHaveBeenCalledWith('loop-1', VIA)
  })

  it('starts a loop once, busy meanwhile, and says why when refused', async () => {
    const store = await storeOf(goalAnswer())
    const input = {
      goalId: 'goal-1',
      spendCapUsd: 250,
      agents: [{ id: 'agent-0', runner: 'api' as const }],
    }
    expect(await store.start({ ...input, spendCapUsd: 0 })).toBe(false)
    expect(await store.start({ ...input, goalId: '' })).toBe(false)
    api.startGoalLoop.mockRejectedValueOnce(new Error('Only one loop runs at a time.'))
    const refused = store.start(input)
    expect(store.getState().starting).toBe(true)
    expect(await store.start(input)).toBe(false)
    expect(await refused).toBe(false)
    expect(store.getState()).toMatchObject({
      starting: false,
      error: 'Only one loop runs at a time.',
    })
    api.startGoalLoop.mockResolvedValue(AT_WORK)
    expect(await store.start(input)).toBe(true)
    expect(api.startGoalLoop).toHaveBeenLastCalledWith({
      projectId: 'shop',
      goalId: 'goal-1',
      spendCapUsd: 250,
      agents: [{ runner: 'api' }],
      ...VIA,
    })
    expect(store.getState()).toMatchObject({ starting: false, error: null })
    expect(stateOf(store)).toBe('working')
  })

  it.each(['working', 'needs', 'budget'] as const)(
    'keeps the page of a loop that is not over: %s',
    async (state) => {
      const store = await storeOf(goalAnswer(goalLoop({ state })))
      store.chooseNew()
      expect(store.getState().choosing).toBe(false)
    },
  )

  it.each(OVER)('gives way to the start card once %s, until a loop started', async (state) => {
    const store = await storeOf(goalAnswer(goalLoop({ state })))
    store.chooseNew()
    expect(store.getState().choosing).toBe(true)
    api.startGoalLoop.mockResolvedValue(AT_WORK)
    await store.start({ goalId: 'goal-1', spendCapUsd: 250, agents: ONE })
    expect(store.getState().choosing).toBe(false)
  })

  it.each([
    ['another loop', goalAnswer(goalLoopAtWork({ id: 'loop-2' }))],
    ['another loop that is over too', goalAnswer(goalLoop({ id: 'loop-2', state: 'reached' }))],
    ['the same loop at work', AT_WORK],
  ])('shows %s that came meanwhile, not the start card', async (_shape, answer) => {
    const store = await storeOf(goalAnswer(goalLoop({ state: 'reached' })))
    store.chooseNew()
    store.onAnswer(goalAnswer(goalLoop({ state: 'reached', spentUsd: 45 })))
    expect(store.getState().choosing).toBe(true)
    store.onAnswer(answer)
    expect(store.getState().choosing).toBe(false)
  })

  it.each(OVER)(
    'goes back from the start card to the loop that is %s, sending nothing',
    async (state) => {
      const store = await storeOf(goalAnswer(goalLoop({ state })))
      store.chooseNew()
      store.leaveNew()
      expect(store.getState().choosing).toBe(false)
      expect(stateOf(store)).toBe(state)
      expect(api.startGoalLoop).not.toHaveBeenCalled()
    },
  )

  it('sends a start pressed while the stop is on its way once that has settled', async () => {
    const store = await storeOf(AT_WORK)
    const answer = deferred<GoalLoopAnswer>()
    api.stopGoalLoop.mockReturnValue(answer.promise)
    store.requestStop()
    const stopping = store.confirmStop()
    store.chooseNew()
    api.startGoalLoop.mockResolvedValue(goalAnswer(goalLoopAtWork({ id: 'loop-2' })))
    const starting = store.start({ goalId: 'goal-1', spendCapUsd: 250, agents: ONE })
    await Promise.resolve()
    expect(store.getState().starting).toBe(true)
    expect(api.startGoalLoop).not.toHaveBeenCalled()
    answer.resolve(goalAnswer(goalLoop({ state: 'stopped' })))
    expect(await stopping).toBe(true)
    expect(await starting).toBe(true)
    expect(store.shownLoop()?.id).toBe('loop-2')
  })

  it('sends no start when the stop before it was refused, and says why that was', async () => {
    const store = await storeOf(AT_WORK)
    const answer = deferred<GoalLoopAnswer>()
    api.stopGoalLoop.mockReturnValue(answer.promise)
    store.requestStop()
    void store.confirmStop()
    store.chooseNew()
    const starting = store.start({ goalId: 'goal-1', spendCapUsd: 250, agents: ONE })
    answer.reject(new Error('It cannot stop now.'))
    expect(await starting).toBe(false)
    expect(api.startGoalLoop).not.toHaveBeenCalled()
    expect(store.getState()).toMatchObject({
      starting: false,
      choosing: false,
      error: 'It cannot stop now.',
    })
    expect(stateOf(store)).toBe('working')
  })

  it('does not go back while a start is on its way', async () => {
    const store = await storeOf(goalAnswer(goalLoop({ state: 'reached' })))
    store.chooseNew()
    api.startGoalLoop.mockReturnValue(new Promise(() => {}))
    void store.start({ goalId: 'goal-1', spendCapUsd: 250, agents: ONE })
    store.leaveNew()
    expect(store.getState().choosing).toBe(true)
  })
})

describe('a loop’s list of agents', () => {
  const AWAY = { away: { why: 'its plan is used up for now', failure: 'quota-exceeded' as const } }
  const FIRST = goalAgent({ cli: 'antigravity', model: 'gemini', ...AWAY })
  const SECOND = goalAgent({ authCredentialId: 'login-2' })
  const LIST = [FIRST, SECOND, GOAL_API_AGENT]
  const [AGY, CODEX, ON_API] = goalAgentDraftsOf(LIST).map(({ id }) => id) as [
    string,
    string,
    string,
  ]
  const live = { ...GOAL_LIVE, agentAt: 1 }
  const withList = (agents = LIST, over: Partial<GoalLoopView> = {}) =>
    goalAnswer(goalLoopAtWork({ agents, live, ...over }))
  const read = (agents: typeof LIST) =>
    agents.map(({ name: _name, spentUsd: _spentUsd, away: _away, ...agent }) => agent)
  const last = (rows: readonly GoalAgentDraft[]) => movedGoalAgent(rows, AGY, 2)
  const refusal = (status: number, data: Record<string, unknown>) =>
    Object.assign(new Error('x'), { isAxiosError: true, response: { status, data } })
  const models = (store: GoalLoopStore) => store.shownLoop()?.agents.map(({ model }) => model)
  const drafted = (store: GoalLoopStore) => store.getState().agentsDraft?.rows.map(({ id }) => id)

  it('is changed on its own copy, and is no change once it is back as it was', async () => {
    const store = await storeOf(withList())
    store.editAgents(last)
    expect(drafted(store)).toEqual([CODEX, ON_API, AGY])
    expect(models(store)).toEqual(['gemini', 'gpt-5', 'claude-opus-5-5'])
    store.editAgents((rows) => movedGoalAgent(rows, AGY, 0))
    expect(drafted(store)).toBeUndefined()
    expect(await store.saveAgents()).toBe(false)
    expect(api.saveGoalLoopAgents).not.toHaveBeenCalled()
  })

  it('is saved at once and whole, an agent that is away still away and the round’s own still at work', async () => {
    const store = await storeOf(withList())
    store.editAgents(last)
    const answer = deferred<GoalLoopAnswer>()
    api.saveGoalLoopAgents.mockReturnValue(answer.promise)
    const sent = store.saveAgents()
    expect(store.getState()).toMatchObject({ agentsDraft: undefined, agentsSaved: 6 })
    expect(store.shownLoop()).toMatchObject({
      agents: [{ model: 'gpt-5' }, { runner: 'api' }, { model: 'gemini', ...AWAY }],
      live: { agentAt: 0 },
    })
    await Promise.resolve()
    expect(api.saveGoalLoopAgents).toHaveBeenCalledExactlyOnceWith('loop-1', {
      agents: [
        expect.objectContaining({ cliTool: 'codex', cliCredentialId: 'login-2' }),
        expect.objectContaining({ runner: 'api', llmModel: 'claude-opus-5-5' }),
        expect.objectContaining({ cliTool: 'antigravity' }),
      ],
      lastRead: read(LIST),
      ...VIA,
    })
    answer.resolve(withList([SECOND, GOAL_API_AGENT, FIRST]))
    expect(await sent).toBe(true)
    expect(store.getState()).toMatchObject({ agentsSaved: 6, pending: [] })
    store.editAgents(last)
    expect(store.getState().agentsSaved).toBeUndefined()
  })

  it('is not sent with an agent in it that the shared rules refuse, nor empty', async () => {
    const store = await storeOf(withList())
    store.editAgents((rows) => [...rows, { ...rows[1]!, id: 'new-1' }])
    expect(await store.saveAgents()).toBe(false)
    store.editAgents(() => [])
    expect(await store.saveAgents()).toBe(false)
    expect(api.saveGoalLoopAgents).not.toHaveBeenCalled()
  })

  it('gives the changes back when it is refused, with why at the agent it is about', async () => {
    const store = await storeOf(withList())
    store.editAgents(last)
    api.saveGoalLoopAgents.mockRejectedValue(
      refusal(400, { error: 'Agent 2 of the list: composer has no list price.', agentAt: 1 }),
    )
    expect(await store.saveAgents()).toBe(false)
    expect(models(store)).toEqual(['gemini', 'gpt-5', 'claude-opus-5-5'])
    expect(drafted(store)).toEqual([CODEX, ON_API, AGY])
    expect(store.getState()).toMatchObject({
      error: null,
      agentsSaved: undefined,
      agentsRefusal: { of: 'save', text: 'composer has no list price.', id: ON_API },
    })
    store.editAgents((rows) => rows.slice(1))
    expect(store.getState().agentsRefusal).toBeUndefined()
  })

  it('keeps what was changed after the save that was refused, and marks the agent in it', async () => {
    const store = await storeOf(withList())
    store.editAgents(last)
    const answer = deferred<GoalLoopAnswer>()
    api.saveGoalLoopAgents.mockReturnValue(answer.promise)
    const sent = store.saveAgents()
    store.editAgents((rows) => rows.filter(({ runner }) => runner === 'cli'))
    answer.reject(refusal(400, { error: 'Agent 3 of the list: gemini is gone.', agentAt: 2 }))
    expect(await sent).toBe(false)
    const { agentsDraft, agentsRefusal } = store.getState()
    expect(agentsDraft?.rows.map(({ model }) => model)).toEqual(['gpt-5', 'gemini'])
    expect(agentsRefusal).toMatchObject({ text: 'gemini is gone.', id: agentsDraft?.rows[1]?.id })
    expect(agentsDraft?.from.map(({ model }) => model)).toEqual([
      'gemini',
      'gpt-5',
      'claude-opus-5-5',
    ])
  })

  it('keeps the changes when the list was changed elsewhere, and then says which one it read', async () => {
    const store = await storeOf(withList())
    store.editAgents(last)
    store.onAnswer(withList([SECOND]))
    expect(drafted(store)).toEqual([CODEX, ON_API, AGY])
    expect(store.getState().agentsDraft?.from).toHaveLength(3)
    api.saveGoalLoopAgents.mockResolvedValue(withList([SECOND, GOAL_API_AGENT, FIRST]))
    expect(await store.saveAgents()).toBe(true)
    expect(api.saveGoalLoopAgents.mock.calls[0]?.[1].lastRead).toEqual(read([SECOND]))
  })

  it('reads the list again when another one was there first, the changes kept', async () => {
    const store = await storeOf(withList())
    store.editAgents(last)
    api.saveGoalLoopAgents.mockRejectedValue(refusal(409, { error: 'No longer the ones.' }))
    api.readGoalLoop.mockResolvedValue(withList([SECOND]))
    await store.saveAgents()
    await vi.waitFor(() => expect(models(store)).toEqual(['gpt-5']))
    expect(drafted(store)).toEqual([CODEX, ON_API, AGY])
    expect(store.getState().agentsRefusal).toEqual({ of: 'save', text: 'No longer the ones.' })
  })

  it('goes with its loop, and is put away by Undo changes', async () => {
    const store = await storeOf(withList())
    store.editAgents(last)
    store.undoAgents()
    expect(drafted(store)).toBeUndefined()
    store.editAgents(last)
    store.onAnswer(withList(LIST, { id: 'loop-2' }))
    expect(drafted(store)).toBeUndefined()
  })

  it('has one agent tried again at once, by its place in the saved list, and leaves the changes alone', async () => {
    const store = await storeOf(withList())
    store.editAgents(last)
    api.tryGoalLoopAgentAgain.mockResolvedValue(withList([{ ...FIRST, away: undefined }]))
    const sent = store.tryAgentAgain(AGY)
    expect(store.shownLoop()?.agents[0]).not.toHaveProperty('away')
    expect(drafted(store)).toEqual([CODEX, ON_API, AGY])
    expect(await store.tryAgentAgain(AGY)).toBe(false)
    expect(await sent).toBe(true)
    expect(api.tryGoalLoopAgentAgain).toHaveBeenCalledExactlyOnceWith('loop-1', {
      agentAt: 0,
      lastRead: read(LIST),
      ...VIA,
    })
    expect(await store.tryAgentAgain(CODEX)).toBe(false)
  })

  it('takes a refused try back, with why at that agent', async () => {
    const store = await storeOf(withList())
    api.tryGoalLoopAgentAgain.mockRejectedValue(refusal(409, { error: 'its limit is used up.' }))
    expect(await store.tryAgentAgain(AGY)).toBe(false)
    expect(store.shownLoop()?.agents[0]).toMatchObject(AWAY)
    expect(store.getState().agentsRefusal).toEqual({
      of: 'try-again',
      text: 'its limit is used up.',
      id: AGY,
    })
  })

  it('forgets why a try was refused once the panel is left, or its agent was put right elsewhere', async () => {
    const store = await storeOf(withList())
    api.tryGoalLoopAgentAgain.mockRejectedValue(
      refusal(409, { error: 'The backend is restarting.' }),
    )
    api.readGoalLoop.mockResolvedValue(withList())
    await store.tryAgentAgain(AGY)
    store.leaveAgents()
    expect(store.getState().agentsRefusal).toBeUndefined()
    await store.tryAgentAgain(AGY)
    store.onAnswer(withList([SECOND, FIRST]))
    expect(store.getState().agentsRefusal).toMatchObject({ id: AGY })
    expect(store.agentRows().map(({ id }) => id)).toEqual([CODEX, AGY])
    store.onAnswer(withList([SECOND, { ...FIRST, away: undefined }]))
    expect(store.getState().agentsRefusal).toBeUndefined()
  })

  it('keeps why a save was refused with the changes when the panel is left', async () => {
    const store = await storeOf(withList())
    store.editAgents(last)
    api.saveGoalLoopAgents.mockRejectedValue(refusal(400, { error: 'x is gone.', agentAt: 1 }))
    await store.saveAgents()
    store.leaveAgents()
    expect(store.getState().agentsRefusal).toMatchObject({ of: 'save', id: ON_API })
  })

  it('knows an agent by what it is as soon as it is saved, and still so when that is refused', async () => {
    const store = await storeOf(withList())
    store.editAgents((rows) =>
      rows.map((row) => (row.id === CODEX ? { ...row, model: 'mini' } : row)),
    )
    expect(drafted(store)).toEqual([AGY, CODEX, ON_API])
    api.saveGoalLoopAgents.mockRejectedValue(refusal(400, { error: 'No price.', agentAt: 1 }))
    const sent = store.saveAgents()
    const shown = store.agentRows().map(({ id }) => id)
    expect(shown).toEqual([AGY, 'codex/login-2/mini', ON_API])
    await sent
    expect(drafted(store)).toEqual(shown)
    expect(store.getState().agentsRefusal?.id).toBe(shown[1])
  })

  it('sends a try only once the save before it has settled, on the list that is saved then', async () => {
    const store = await storeOf(withList())
    store.editAgents(last)
    const answer = deferred<GoalLoopAnswer>()
    const saved = [SECOND, GOAL_API_AGENT, FIRST]
    api.saveGoalLoopAgents.mockReturnValue(answer.promise)
    api.tryGoalLoopAgentAgain.mockResolvedValue(withList(saved))
    const saving = store.saveAgents()
    const trying = store.tryAgentAgain(AGY)
    await Promise.resolve()
    expect(api.tryGoalLoopAgentAgain).not.toHaveBeenCalled()
    answer.resolve(withList(saved))
    expect(await saving).toBe(true)
    expect(await trying).toBe(true)
    expect(api.tryGoalLoopAgentAgain.mock.calls[0]?.[1]).toMatchObject({
      agentAt: 2,
      lastRead: read(saved),
    })
  })

  it('says at the agent of a start why the start was refused', async () => {
    const store = await storeOf(goalAnswer())
    const agents = [...ONE, { id: 'new-1', runner: 'cli' as const, cli: 'codex' }]
    api.startGoalLoop.mockRejectedValue(
      refusal(400, { error: 'Agent 2 of the list: Pick a model.', agentAt: 1 }),
    )
    expect(await store.start({ goalId: 'goal-1', spendCapUsd: 250, agents })).toBe(false)
    expect(store.getState()).toMatchObject({
      starting: false,
      error: null,
      agentsRefusal: { of: 'start', text: 'Pick a model.', id: 'new-1' },
    })
    store.fillStart({ budget: '90' })
    expect(store.getState().agentsRefusal).toBeDefined()
    store.fillStart({ agents })
    expect(store.getState().agentsRefusal).toBeUndefined()
  })
})

describe('the store of a project', () => {
  let session = {}
  const kept = (projectId = 'shop') =>
    goalLoopStoreFor(
      session,
      projectId,
      () => 'web',
      () => GOAL_NOW,
    )
  const swapped = (rows: readonly GoalAgentDraft[]) => [...rows].reverse()
  const two = () =>
    goalAnswer(goalLoopAtWork({ agents: [goalAgent({ model: 'mini' }), goalAgent()] }))

  beforeEach(() => {
    session = {}
  })

  it('is one for the session, so that changes which are not saved outlive leaving the tab', async () => {
    api.readGoalLoop.mockResolvedValue(two())
    const store = kept()
    await store.enter()
    store.editAgents(swapped)
    store.fillStart({ budget: '60' })
    store.requestStop()
    api.readGoalLoop.mockResolvedValue(two())
    expect(kept()).toBe(store)
    expect(kept('other')).not.toBe(store)
    await kept().enter()
    expect(api.readGoalLoop).toHaveBeenCalledTimes(2)
    expect(store.getState()).toMatchObject({
      agentsDraft: { rows: [{ model: 'gpt-5' }, { model: 'mini' }] },
      startForm: { budget: '60' },
      stopAsked: false,
    })
  })

  it('counts “since your last look” anew each time the page opens', async () => {
    const looked = (value: number) => goalAnswer(goalLoopAtWork({ look: { at: 1, value } }))
    api.readGoalLoop.mockResolvedValue(looked(20))
    await kept().enter()
    api.readGoalLoop.mockResolvedValue(looked(15))
    await kept().enter()
    expect(kept().getState().look?.value).toBe(15)
  })

  it('has the start empty again once a loop was started on it', async () => {
    const store = await storeOf(goalAnswer())
    store.fillStart({ goalId: 'goal-1', budget: '250', agents: ONE })
    api.startGoalLoop.mockResolvedValue(goalAnswer(goalLoopAtWork()))
    expect(await store.start({ goalId: 'goal-1', spendCapUsd: 250, agents: ONE })).toBe(true)
    expect(store.getState().startForm).toEqual({ budget: '' })
  })
})
