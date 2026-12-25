import { describe, expect, it, vi } from 'vitest'
import type { GoalLoopView } from 'thefactory-tools/types'
import { FakeGoalLoops } from './FakeGoalLoops'
import {
  FAKE_GOAL_ID,
  FAKE_GOAL_LOOP_ID as ID,
  FAKE_GOAL_LOOP_NOW,
  FAKE_GOAL_LOOP_SCENES,
} from './fixtures/goalLoopConstants'
import { FAKE_GROUP_ID, FAKE_PROJECT_ID } from './fixtures/projects'

const refuse = (status: number, message: string): never => {
  throw new Error(`${status} ${message}`)
}

function loops(scene?: string) {
  const emit = vi.fn()
  const fake = new FakeGoalLoops({
    ...(scene ? { scene } : {}),
    now: () => FAKE_GOAL_LOOP_NOW,
    emit,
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
    expect(() => fake.read('nope', refuse)).toThrow(/^404 /)
  })

  it('approves the measured commit only, and goes on with the next round in a new batch', () => {
    const { fake, loop } = loops()
    const { commit } = loop().waits!.signOff!.confirmation
    expect(() => fake.signOff(ID, { choice: 'approve', commit: 'x' }, refuse)).toThrow(/^409 /)
    fake.signOff(ID, { choice: 'approve', commit }, refuse)
    expect(loop()).toMatchObject({ state: 'working', now: 12, live: { round: 16, step: 'Build' } })
    expect(loop()).not.toHaveProperty('waits')
    expect(loop().rounds.at(-1)).toMatchObject({ n: 16, batch: 4 })
    expect(() => fake.signOff(ID, { choice: 'approve', commit }, refuse)).toThrow(/^409 /)
  })

  it('takes a rejected batch off, and only that one', () => {
    const { fake, loop } = loops()
    const { commit } = loop().waits!.signOff!.confirmation
    fake.signOff(ID, { choice: 'reject', note: 'Wrong direction', commit }, refuse)
    expect(loop()).toMatchObject({ state: 'working', now: 19 })
    expect(loop().rounds.filter((round) => round.result === 'kept')).toHaveLength(5)
    expect(loop().rounds[14]).toMatchObject({ result: 'dropped', why: 'rejected by you' })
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

    const moved = loops('not-confirmed')
    moved.fake.goOn(ID, refuse)
    expect(moved.loop()).toMatchObject({ state: 'working', now: 19 })
    expect(moved.loop().rounds[14]).toMatchObject({
      result: 'dropped',
      why: 'did not hold on the project as it is now: 2 tests that passed now fail',
    })
    expect(() => loops('needs').fake.goOn(ID, refuse)).toThrow(/^409 /)
  })

  it('goes on once its budget is raised, and refuses to raise it by nothing', () => {
    const { fake, loop } = loops('budget')
    expect(() => fake.raise(ID, 0, refuse)).toThrow(/^400 /)
    expect(() => fake.raise(ID, undefined, refuse)).toThrow(/^400 /)
    fake.raise(ID, 250, refuse)
    expect(loop()).toMatchObject({ state: 'working', budgetUsd: 510 })
    const waiting = loops('needs')
    waiting.fake.raise(ID, 250, refuse)
    expect(waiting.loop()).toMatchObject({ state: 'needs', budgetUsd: 750 })
  })

  it('starts a goal it has, one loop at a time, with a budget for a round', () => {
    const { fake, loop } = loops('none')
    expect(() => fake.start({ goalId: 'x', spendCapUsd: 250 }, refuse)).toThrow(/^404 /)
    expect(() => fake.start({ goalId: FAKE_GOAL_ID, spendCapUsd: 39 }, refuse)).toThrow(/^400 /)
    expect(() => fake.start({ goalId: FAKE_GOAL_ID }, refuse)).toThrow(/^400 /)
    fake.start({ goalId: FAKE_GOAL_ID, spendCapUsd: 250 }, refuse)
    expect(loop()).toMatchObject({
      state: 'working',
      budgetUsd: 250,
      start: 31,
      now: 31,
      live: { round: 1 },
    })
    expect(loop()).not.toHaveProperty('look')
    expect(() => fake.start({ goalId: FAKE_GOAL_ID, spendCapUsd: 250 }, refuse)).toThrow(/^409 /)
    fake.stop(loop().id, refuse)
    const stopped = loop().id
    fake.start({ goalId: FAKE_GOAL_ID, spendCapUsd: 250 }, refuse)
    expect(loop().id).not.toBe(stopped)
  })

  it('reaches the target when the approved change is there', () => {
    const { fake, loop } = loops('needs')
    const { commit } = loop().waits!.signOff!.confirmation
    loop().waits!.signOff!.after = 0
    fake.signOff(ID, { choice: 'approve', commit }, refuse)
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
      () => fake.raise('x', 250, refuse),
      () => fake.signOff('x', {}, refuse),
    ])
      expect(act).toThrow(/^404 /)
  })

  it('has a run for the round at work only', () => {
    expect(loops('working').fake.run()).toMatchObject({ goalRound: { round: 16 } })
    expect(loops('needs').fake.run()).toBeUndefined()
    expect(loops('none').fake.run()).toBeUndefined()
  })
})
