import { describe, expect, it } from 'vitest'
import type { GoalLoopView } from 'thefactory-tools/types'
import { applyGoalLoopAction, goalLoopActionWaits, sameGoalLoopAction } from './goalLoopActions'
import type { GoalLoopAction } from './goalLoopViewTypes'
import { GOAL_NOW, goalLoop, goalLoopAtSignOff, goalLoopAtWork } from './testUtils/goalLoopFakes'

const loopId = 'loop-1'
const after = (loop: GoalLoopView, action: GoalLoopAction) =>
  applyGoalLoopAction(loop, action, GOAL_NOW)
const resultOf = (loop: GoalLoopView, n: number) => loop.rounds.find((r) => r.n === n)

const signOff = (over: Partial<Extract<GoalLoopAction, { kind: 'sign-off' }>> = {}) =>
  ({ kind: 'sign-off', loopId, choice: 'approve', commit: 'whole1', ...over }) as const

describe('an action shown before the backend answered', () => {
  it('stop drops the round at work and keeps everything kept', () => {
    const next = after(goalLoopAtWork(), { kind: 'stop', loopId })
    expect(next).toMatchObject({ state: 'stopped', line: 'Stopped by you', now: 15 })
    expect(next).not.toHaveProperty('live')
    expect(resultOf(next, 5)).toMatchObject({
      result: 'dropped',
      why: 'stopped by you',
      endedAt: GOAL_NOW,
    })
    expect(resultOf(next, 3)!.result).toBe('kept')
  })

  it('leaves nothing at work that the action ended, and shows an approval on its way in', () => {
    const work = { at: 'sign-off', steps: [] } as const
    const facts = { work: { ...work, steps: [] }, signOffIn: { kept: 1, rounds: 4 } }
    const stopped = after(goalLoopAtWork(facts), { kind: 'stop', loopId })
    for (const part of ['work', 'signOffIn']) expect(stopped).not.toHaveProperty(part)
    const asked = goalLoopAtSignOff({ work: facts.work })
    expect(after(asked, signOff()).work).toEqual({ at: 'bring-in', since: GOAL_NOW, steps: [] })
    expect(after(asked, signOff({ choice: 'reject' }))).not.toHaveProperty('work')
  })

  it('stop leaves no step of the dropped round at work, and none measured that was not', () => {
    const steps = (at: 'Build' | 'Measure') => {
      const loop = goalLoopAtWork()
      const names = ['Build', 'Checks', 'Review', 'Measure', 'Verdict'] as const
      const stands = names.map((name, i) => ({
        name,
        state: i < names.indexOf(at) ? 'done' : name === at ? 'now' : 'off',
      })) satisfies GoalLoopView['rounds'][number]['steps']
      const rounds = loop.rounds.map((round) =>
        round.n === 5 ? { ...round, steps: stands } : round,
      )
      const next = after({ ...loop, rounds }, { kind: 'stop', loopId })
      return resultOf(next, 5)!.steps.map((step) => step.state)
    }
    expect(steps('Build')).toEqual(['done', 'off', 'off', 'off', 'done'])
    expect(steps('Measure')).toEqual(['done', 'done', 'done', 'off', 'done'])
  })

  it('stop takes a waiting loop’s question away, and leaves an ended one alone', () => {
    expect(after(goalLoopAtSignOff(), { kind: 'stop', loopId })).not.toHaveProperty('waits')
    const reached = goalLoop({ state: 'reached' })
    expect(after(reached, { kind: 'stop', loopId })).toBe(reached)
  })

  it('start again works on an ended loop only', () => {
    const revive = { kind: 'revive', loopId } as const
    const next = after(goalLoop({ state: 'stopped', line: 'Stopped by you' }), revive)
    expect(next.state).toBe('working')
    expect(next).not.toHaveProperty('line')
    expect(after(goalLoop({ state: 'ended' }), revive).state).toBe('working')
    const waiting = goalLoopAtSignOff()
    expect(after(waiting, revive)).toBe(waiting)
  })

  it('a larger budget sends a waiting loop on, and is never added twice', () => {
    const add = { kind: 'budget', loopId, byUsd: 250, toUsd: 450 } as const
    const waits = { kind: 'budget', text: 'x', since: 0 } as const
    const next = after(goalLoop({ state: 'budget', waits }), add)
    expect(next).toMatchObject({ state: 'working', budgetUsd: 450 })
    expect(next).not.toHaveProperty('waits')
    expect(after(next, add)).toBe(next)
    expect(after(goalLoopAtSignOff(), add)).toMatchObject({ state: 'needs', budgetUsd: 450 })
  })

  it('go on changes no result: what no longer held was taken off when that was found', () => {
    const goOn = { kind: 'go-on', loopId } as const
    for (const kind of ['host-fault', 'not-confirmed'] as const) {
      const loop = goalLoop({ state: 'needs', line: 'x', waits: { kind, text: 'x', since: 0 } })
      const next = after(loop, goOn)
      expect(next).toMatchObject({ state: 'working', now: 15, rounds: loop.rounds })
      expect(next).not.toHaveProperty('waits')
      expect(next).not.toHaveProperty('line')
    }
    for (const loop of [goalLoopAtWork(), goalLoopAtSignOff()]) expect(after(loop, goOn)).toBe(loop)
  })

  it('approve goes on, or reaches the target, with what was signed off in the project', () => {
    const next = after(goalLoopAtSignOff(), signOff())
    expect(next).toMatchObject({ state: 'working', now: 15 })
    expect(next.rounds.map((round) => round.broughtIn)).toEqual([true, false, true, false])
    expect(after(goalLoopAtSignOff({ target: 15 }), signOff()).state).toBe('reached')
  })

  it('reject takes the kept rounds off and the number back', () => {
    const next = after(goalLoopAtSignOff(), signOff({ choice: 'reject', note: 'Wrong direction' }))
    expect(next).toMatchObject({ state: 'working', now: 17 })
    expect(resultOf(next, 3)).toMatchObject({
      result: 'dropped',
      why: 'rejected by you: Wrong direction',
      broughtIn: false,
    })
    const wordless = after(goalLoopAtSignOff(), signOff({ choice: 'reject' }))
    expect(resultOf(wordless, 3)!.why).toBe('rejected by you')
  })

  it('never decides another commit, or another loop', () => {
    const loop = goalLoopAtSignOff()
    expect(after(loop, signOff({ commit: 'other' }))).toBe(loop)
    expect(after(loop, signOff({ loopId: 'other' }))).toBe(loop)
    const working = goalLoopAtWork()
    expect(after(working, signOff())).toBe(working)
  })

  it('tells two actions apart by what they do and to which loop', () => {
    const stop = { kind: 'stop', loopId } as const
    expect(sameGoalLoopAction(stop, { ...stop })).toBe(true)
    expect(sameGoalLoopAction(stop, { kind: 'revive', loopId })).toBe(false)
    expect(sameGoalLoopAction(stop, { kind: 'stop', loopId: 'other' })).toBe(false)
  })

  it('lets only stop and start again wait for each other', () => {
    expect(goalLoopActionWaits({ kind: 'stop', loopId })).toBe(true)
    expect(goalLoopActionWaits({ kind: 'revive', loopId })).toBe(true)
    expect(goalLoopActionWaits({ kind: 'go-on', loopId })).toBe(false)
    expect(goalLoopActionWaits(signOff())).toBe(false)
  })
})
