import { describe, expect, it } from 'vitest'
import type { GoalLoopView } from 'thefactory-tools/types'
import { FAKE_GOAL_LOOP_NOW as now, FAKE_GOAL_LOOP_SCENES } from './goalLoopConstants'
import { fakeGoalLoopOnClock, fakeGoalLoopScene, type FakeGoalLoopSceneId } from './goalLoops'
import { withFakeGoalTallies } from './goalLoopTallies'

const loopOf = (scene: FakeGoalLoopSceneId): GoalLoopView => fakeGoalLoopScene(scene, { now }).loop!
const talliesOf = ({ agents }: GoalLoopView) => agents.flatMap(({ tally }) => tally ?? [])

describe('what the agents of the sample loop did', () => {
  it('adds up to what the loop used, in every scene', () => {
    for (const scene of FAKE_GOAL_LOOP_SCENES.filter((one) => one !== 'none')) {
      const loop = loopOf(scene)
      const usedUsd = talliesOf(loop).reduce((sum, tally) => sum + tally.usedUsd, 0)
      expect(usedUsd, scene).toBeCloseTo(loop.spentUsd, 1)
      for (const { spentUsd, tally } of loop.agents) {
        expect(tally === undefined, scene).toBe(spentUsd === 0 && !tally?.ticking)
      }
    }
  })

  it('splits all of the time, and goes on only for an agent at work', () => {
    for (const scene of FAKE_GOAL_LOOP_SCENES.filter((one) => one !== 'none')) {
      const { agents, live, work } = loopOf(scene)
      for (const [at, { tally }] of agents.entries()) {
        if (!tally) continue
        const { thinkingMs, toolMs, systemMs, otherMs, runningMs } = tally.time
        const parts = thinkingMs + toolMs + systemMs + otherMs + runningMs
        expect(Math.abs(parts - tally.workMs), scene).toBeLessThanOrEqual(1)
        expect(otherMs, scene).toBeGreaterThanOrEqual(0)
        const isAtWork = live?.agentAt === at && work?.agent !== undefined
        expect(tally.ticking, `${scene}, agent ${at + 1}`).toBe(isAtWork)
      }
    }
  })

  it('has one that gave up early, one at work and one that did nothing when a loop has begun', () => {
    const [first, second, third] = loopOf('agents-begun').agents
    expect(first).toMatchObject({
      away: { failure: 'quota-exceeded' },
      tally: { rounds: [1], attempts: 1, usedUsd: 0.1, ticking: false },
    })
    expect(second).toMatchObject({ tally: { rounds: [1], attempts: 2, ticking: true } })
    expect(third).toMatchObject({ spendCapUsd: 100, spentUsd: 0 })
    expect(third).not.toHaveProperty('tally')
  })

  it('goes on with the clock', () => {
    const later = now + 60_000
    const loop = loopOf('agents-begun')
    const next = withFakeGoalTallies(fakeGoalLoopOnClock(loop, later), later)
    expect(next.agents[1]!.tally!.workMs).toBe(loop.agents[1]!.tally!.workMs + 60_000)
    expect(next.agents[1]!.tally!.usedUsd).toBeGreaterThan(loop.agents[1]!.tally!.usedUsd)
    expect(next.agents[0]!.tally).toMatchObject({ workMs: loop.agents[0]!.tally!.workMs })
  })
})
