import { describe, expect, it, vi } from 'vitest'
import type { GoalLoopView } from 'thefactory-tools/types'
import type { StartGoalLoopData } from '../headless/api/generated/types.gen'
import { FakeGoalLoops, type FakeGoalLoopsOptions } from './FakeGoalLoops'
import {
  FAKE_GOAL_ID,
  FAKE_GOAL_LOOP_ID as ID,
  FAKE_GOAL_LOOP_NOW,
  FAKE_GOAL_LOOP_SCENES,
} from './fixtures/goalLoopConstants'
import { FAKE_GROUP_ID, FAKE_PROJECT_ID } from './fixtures/projects'

const VIA = { decidedVia: 'web' } as const
const startOf = (over: Partial<StartGoalLoopData['body']> = {}): StartGoalLoopData['body'] => ({
  ...VIA,
  projectId: FAKE_PROJECT_ID,
  goalId: FAKE_GOAL_ID,
  spendCapUsd: 250,
  ...over,
})

const refuse = (status: number, message: string): never => {
  throw new Error(`${status} ${message}`)
}

function loops(scene?: string, over: Partial<FakeGoalLoopsOptions> = {}) {
  const emit = vi.fn()
  const fake = new FakeGoalLoops({
    ...(scene ? { scene } : {}),
    now: () => FAKE_GOAL_LOOP_NOW,
    emit,
    ...over,
  })
  const loop = (): GoalLoopView => fake.read(FAKE_PROJECT_ID, refuse).loop!
  return { fake, emit, loop }
}

const results = (loop: GoalLoopView) => loop.rounds.map((round) => round.result ?? 'at work')

describe('FakeGoalLoops', () => {
  it('starts waiting for a sign-off, or in the scene it is told, and refuses one it has not', () => {
    expect(loops().loop().waits?.kind).toBe('sign-off')
    expect(loops('budget').loop().state).toBe('budget')
    expect(() => loops('nope')).toThrow(/no goal loop scene 'nope'.*needs-pasted/)
  })

  it('goes into every scene on request, and says so on the socket', () => {
    const { fake, emit } = loops()
    for (const scene of FAKE_GOAL_LOOP_SCENES) {
      const answer = fake.show(scene, refuse)
      expect(fake.scenes().scene).toBe(scene)
      expect(emit).toHaveBeenLastCalledWith('goal:loop-update', answer)
      expect(fake.read(FAKE_PROJECT_ID, refuse)).toBe(answer)
    }
    expect(() => fake.show('nope', refuse)).toThrow(/^404 /)
    expect(() => fake.show(undefined, refuse)).toThrow(/^404 /)
  })

  it('has no goal on another project, and none for a group', () => {
    const { fake } = loops()
    expect(fake.read('thefactory-ui', refuse)).toEqual({ projectId: 'thefactory-ui', goals: [] })
    expect(() => fake.read(FAKE_GROUP_ID, refuse)).toThrow(/^400 Goals for groups come later/)
    expect(() => fake.read('nope', refuse)).toThrow('404 There is no project nope.')
  })

  it('approves the measured commit only, and goes on with the next round in a new batch', () => {
    const { fake, loop } = loops()
    const { commit } = loop().waits!.signOff!.confirmation
    expect(() => fake.signOff(ID, { ...VIA, choice: 'approve', commit: 'x' }, refuse)).toThrow(
      /^409 /,
    )
    fake.signOff(ID, { ...VIA, choice: 'approve', commit }, refuse)
    expect(loop()).toMatchObject({ state: 'working', now: 12, live: { round: 16, step: 'Build' } })
    expect(loop()).not.toHaveProperty('waits')
    expect(loop().rounds.at(-1)).toMatchObject({ n: 16, batch: 4, broughtIn: false })
    for (const round of loop().rounds) expect(round.broughtIn).toBe(round.result === 'kept')
    expect(() => fake.signOff(ID, { ...VIA, choice: 'approve', commit }, refuse)).toThrow(/^409 /)
  })

  it('takes a rejected batch off, and only that one', () => {
    const { fake, loop } = loops()
    const { commit } = loop().waits!.signOff!.confirmation
    fake.signOff(ID, { ...VIA, choice: 'reject', note: 'Wrong direction', commit }, refuse)
    expect(loop()).toMatchObject({ state: 'working', now: 19 })
    expect(loop().rounds.filter((round) => round.result === 'kept')).toHaveLength(5)
    expect(loop().rounds[14]).toMatchObject({
      result: 'dropped',
      why: 'rejected by you: Wrong direction',
    })
    expect(loop().rounds.at(-1)).toMatchObject({ before: 19 })
  })

  it('stops with the round at work dropped, and starts again with a next one', () => {
    const { fake, loop } = loops('working')
    fake.stop(ID, refuse)
    expect(loop()).toMatchObject({ state: 'stopped', now: 12, line: 'Stopped by you' })
    expect(loop()).not.toHaveProperty('live')
    expect(results(loop()).at(-1)).toBe('dropped')
    expect(() => fake.stop(ID, refuse)).toThrow(/^409 /)
    fake.revive(ID, refuse)
    expect(loop()).toMatchObject({ state: 'working', live: { round: 17 } })
    expect(loop().rounds.at(-1)!.batch).toBe(3)
    expect(() => fake.revive(ID, refuse)).toThrow(/^409 /)
  })

  it('waits for the same thing again once a waiting loop was stopped and started', () => {
    for (const scene of ['needs', 'budget', 'not-confirmed']) {
      const { fake, loop } = loops(scene)
      const before = loop()
      fake.stop(ID, refuse)
      expect(loop()).not.toHaveProperty('waits')
      fake.revive(ID, refuse)
      expect(loop()).toEqual(before)
    }
  })

  it('goes on after a fault with the same round, and after a changed project without the batch', () => {
    const fault = loops('host-fault')
    fault.fake.goOn(ID, refuse)
    expect(fault.loop()).toMatchObject({ state: 'working', live: { round: 16, step: 'Measure' } })
    expect(fault.loop().rounds).toHaveLength(16)
    expect(fault.loop().spentUsd).toBeCloseTo(loops('host-fault').loop().spentUsd)

    expect(fault.loop().rounds[15]!.startedAt).toBe(
      loops('host-fault').loop().rounds[15]!.startedAt,
    )

    const notStarted = loops('not-started')
    notStarted.fake.goOn(ID, refuse)
    expect(notStarted.loop()).toMatchObject({
      state: 'working',
      live: { round: 18, step: 'Build' },
    })
    expect(notStarted.loop().rounds.at(-1)!.batch).toBe(3)

    const behind = loops('checkout-behind')
    behind.fake.goOn(ID, refuse)
    expect(behind.loop()).toMatchObject({ state: 'working', now: 12 })
    expect(behind.loop().rounds.at(-1)!.batch).toBe(4)

    const moved = loops('not-confirmed')
    const { rounds } = moved.loop()
    moved.fake.goOn(ID, refuse)
    expect(moved.loop()).toMatchObject({ state: 'working', now: 19 })
    expect(moved.loop().rounds.slice(0, -1)).toEqual(rounds)
    expect(() => loops('needs').fake.goOn(ID, refuse)).toThrow(/^409 /)
  })

  it('goes on once a round fits in its raised budget, and refuses to raise it by nothing', () => {
    const { fake, loop } = loops('budget')
    expect(() => fake.raise(ID, { ...VIA, byUsd: 0 }, refuse)).toThrow(/^400 /)
    fake.raise(ID, { ...VIA, byUsd: 30 }, refuse)
    expect(loop()).toMatchObject({ state: 'budget', budgetUsd: 290 })
    fake.raise(ID, { ...VIA, byUsd: 250 }, refuse)
    expect(loop()).toMatchObject({ state: 'working', budgetUsd: 540 })
    const waiting = loops('needs')
    waiting.fake.raise(ID, { ...VIA, byUsd: 250 }, refuse)
    expect(waiting.loop()).toMatchObject({ state: 'needs', budgetUsd: 750 })
    const over = loops('stopped')
    expect(() => over.fake.raise(ID, { ...VIA, byUsd: 250 }, refuse)).toThrow(/^409 /)
  })

  it('starts a goal it has, one loop at a time, with a budget for a round', () => {
    const { fake, loop } = loops('none')
    const refused = (over: Partial<StartGoalLoopData['body']>) =>
      expect(() => fake.start(startOf(over), refuse))
    refused({ projectId: FAKE_GROUP_ID }).toThrow(/^400 Goals for groups come later/)
    refused({ projectId: 'nope' }).toThrow(/^404 /)
    refused({ projectId: 'thefactory-ui' }).toThrow(/^404 There is no approved goal/)
    refused({ goalId: 'x' }).toThrow(/^404 There is no approved goal/)
    refused({ spendCapUsd: 39 }).toThrow(/^400 /)
    fake.start(startOf(), refuse)
    expect(loop()).toMatchObject({
      state: 'working',
      budgetUsd: 250,
      work: { at: 'start', steps: [{ name: 'install', state: 'now' }, { name: 'read-base' }] },
    })
    for (const part of ['start', 'now', 'live']) expect(loop()).not.toHaveProperty(part)
    expect(loop()).not.toHaveProperty('look')
    refused({}).toThrow(/^409 /)
    refused({ spendCapUsd: 39 }).toThrow(/^400 /)
    fake.stop(loop().id, refuse)
    const stopped = loop().id
    expect(loop().agent).toMatchObject({ runner: 'api' })
    fake.start(startOf({ runner: 'cli', cliTool: 'codex', cliModel: 'gpt-5' }), refuse)
    expect(loop().id).not.toBe(stopped)
    expect(loop().agent).toEqual({ runner: 'cli', cli: 'codex', model: 'gpt-5' })
  })

  it('reaches the target when the approved change is there', () => {
    const { fake, loop } = loops('needs')
    const { commit } = loop().waits!.signOff!.confirmation
    loop().waits!.signOff!.after = 0
    fake.signOff(ID, { ...VIA, choice: 'approve', commit }, refuse)
    expect(loop()).toMatchObject({ state: 'reached', line: 'Target reached' })
  })

  it('notes a look at the present number, and refuses a loop it does not hold', () => {
    const { fake, loop } = loops()
    fake.look(ID, refuse)
    expect(loop().look).toEqual({ at: FAKE_GOAL_LOOP_NOW, value: 12 })
    for (const act of [
      () => fake.look('x', refuse),
      () => fake.stop('x', refuse),
      () => fake.revive('x', refuse),
      () => fake.goOn('x', refuse),
      () => fake.raise('x', { ...VIA, byUsd: 250 }, refuse),
      () => fake.signOff('x', { ...VIA, choice: 'approve', commit: 'c' }, refuse),
    ])
      expect(act).toThrow(/^404 /)
  })

  it('goes on with the clock, and says so on the socket only when something changed', () => {
    let now = FAKE_GOAL_LOOP_NOW
    const { fake, emit, loop } = loops('building', { now: () => now })
    fake.tick()
    expect(emit).not.toHaveBeenCalled()
    now += 60_000
    fake.tick()
    expect(emit).toHaveBeenCalledTimes(1)
    expect(emit).toHaveBeenLastCalledWith('goal:loop-update', fake.read(FAKE_PROJECT_ID, refuse))
    expect(loop().work!.agent!.turn).toBe(19)
    now += 60_000
    expect(loop().work!.agent!.turn).toBe(21)
  })

  it('moves by itself only when it is told how often', () => {
    vi.useFakeTimers()
    try {
      let now = FAKE_GOAL_LOOP_NOW
      const still = loops('building', { now: () => now })
      const ticking = loops('building', { now: () => now, tickMs: 3000 })
      now += 60_000
      vi.advanceTimersByTime(3000)
      expect(still.emit).not.toHaveBeenCalled()
      expect(ticking.emit).toHaveBeenCalledTimes(1)
    } finally {
      vi.clearAllTimers()
      vi.useRealTimers()
    }
  })

  it('has a run for the round at work only', () => {
    expect(loops('working').fake.run()).toMatchObject({ goalRound: { round: 16 } })
    expect(loops('needs').fake.run()).toBeUndefined()
    expect(loops('none').fake.run()).toBeUndefined()
  })
})
