import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { GoalLoopAnswer, GoalLoopView } from 'thefactory-tools/types'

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
vi.mock('../api/goalLoopApi', () => api)

import {
  GOAL_NOW,
  goalAnswer,
  goalLoop,
  goalLoopAtSignOff,
  goalLoopAtWork,
} from '../utils/testUtils/goalLoopFakes'
import { GoalLoopStore } from './goalLoopStore'

const VIA = { decidedVia: 'web' }
const AT_WORK = goalAnswer(goalLoopAtWork())
const AT_SIGN_OFF = goalAnswer(goalLoopAtSignOff())
const STOPPED = goalAnswer(goalLoop({ state: 'stopped', line: 'Stopped by you' }))
const OVER = ['reached', 'stopped', 'ended'] as const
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
    const input = { goalId: 'goal-1', spendCapUsd: 250, agent: { runner: 'api' as const } }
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
      runner: 'api',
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
    await store.start({ goalId: 'goal-1', spendCapUsd: 250, agent: {} })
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
    const starting = store.start({ goalId: 'goal-1', spendCapUsd: 250, agent: {} })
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
    const starting = store.start({ goalId: 'goal-1', spendCapUsd: 250, agent: {} })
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
    void store.start({ goalId: 'goal-1', spendCapUsd: 250, agent: {} })
    store.leaveNew()
    expect(store.getState().choosing).toBe(true)
  })
})
