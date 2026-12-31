import { describe, expect, it } from 'vitest'
import { goalLoopWork } from '../../headless/utils/goalLoopWork'
import { FAKE_GOAL_LOOP_NOW as NOW } from './goalLoopConstants'
import { fakeGoalLoopOnClock, fakeGoalLoopScene, type FakeGoalLoopSceneId } from './goalLoops'

const MIN = 60_000
const loopOf = (scene: FakeGoalLoopSceneId) => fakeGoalLoopScene(scene, { now: NOW }).loop!
const after = (scene: FakeGoalLoopSceneId, minutes: number) => {
  const now = NOW + minutes * MIN
  const loop = fakeGoalLoopOnClock(loopOf(scene), now)
  return { loop, work: goalLoopWork(loop, now)! }
}
const line = (scene: FakeGoalLoopSceneId, minutes = 0) => after(scene, minutes).work.line
const atWork = (scene: FakeGoalLoopSceneId, minutes = 0) =>
  after(scene, minutes).work.rows.find(({ state }) => !['done', 'next', 'void'].includes(state))!

describe('the moments of “Working now”, in the figures of the accepted board', () => {
  it('installs and reads the starting point before round 1', () => {
    expect(loopOf('installing')).not.toHaveProperty('start')
    expect(line('installing')).toBe('Installing the container')
    expect(atWork('installing')).toMatchObject({ time: '1m', detail: 'Later rounds use it again.' })
    expect(atWork('installing').usual).toBe(
      'No earlier time to compare with. It stops at 60m at the latest.',
    )
    expect(atWork('installing-again')).toMatchObject({ bar: 0.5, usual: 'About 2m last time' })
    expect(line('reading')).toBe('Reading the starting point, run 2 of 3')
    expect(atWork('reading')).toMatchObject({ time: '9m', pill: 'run 2 of 3' })
    expect(atWork('reading-again')).toMatchObject({ bar: 0.45, usual: 'About 20m last time' })
  })

  it('builds and measures a round', () => {
    expect(after('building', 0).work).toMatchObject({
      title: 'Round 16',
      line: 'Round 16: Build, turn 18',
      cost: '$4.10',
      you: 'After 1 more kept round, or 4 more in all',
    })
    expect(atWork('building')).toMatchObject({
      time: '12m',
      pill: 'turn 18, at most 200',
      doing: { text: 'Reads callDependencies.ts' },
      usual: '22 to 41m in the last 5 rounds',
    })
    expect(after('working', 0).work).toMatchObject({
      line: 'Round 16: Measure, run 2',
      cost: '$16.40',
      tried: 'Follow callbacks stored on a class',
    })
    expect(after('working', 0).work.rows.map(({ time }) => time)).toEqual([
      '31m',
      '4m',
      '3m',
      '8m',
      undefined,
    ])
  })

  it('waits for the machine, for an agent’s limit, and for the person to put an agent right', () => {
    expect(line('machine')).toBe('Round 16: Checks, waits its turn')
    expect(after('machine', 0).work.cost).toMatch(/^about \$/)
    expect(line('limit')).toBe('Agent’s limit reached, goes on at 15:05')
    expect(atWork('limit')).toMatchObject({ time: '1h 10m left', usual: '18m of 1h 28m' })
    expect(line('next-try')).toBe('Agent’s limit reached, next try at 14:25')
    expect(line('no-agent')).toBe('No agent can work')
    expect(atWork('no-agent').detail).toBe(
      'No agent can work. Claude Code · opus-5.5: its sign-in is lost.',
    )
    const [first, second] = loopOf('agent-away').agents
    expect(first!.away?.until).toBeGreaterThan(NOW)
    expect(second).not.toHaveProperty('away')
    expect(line('agent-away')).toBe('Round 16: Build, turn 18')
  })

  it('measures the kept rounds together, asks, and brings in', () => {
    expect(line('confirm')).toBe('Measuring the 3 kept rounds together')
    expect(after('confirm', 0).work.you).toBe('In about 21m, for the sign-off')
    expect(atWork('confirm')).toMatchObject({
      time: '4m',
      pill: 'run 2 of 3 or 4',
      usual: 'About 20m last time',
    })
    expect(atWork('needs')).toMatchObject({ name: 'Your sign-off', state: 'hold' })
    expect(line('bring-in')).toBe('Bringing in what you approved')
  })
})

describe('the clock of the sample loop', () => {
  it('goes from the install over the reading into round 1', () => {
    expect(line('installing', 1.1)).toBe('Reading the starting point, run 1 of 3')
    expect(line('installing', 10)).toBe('Reading the starting point, run 2 of 3')
    const { loop, work } = after('installing', 24)
    expect(work.line).toBe('Round 1: Build, turn 3')
    expect(loop).toMatchObject({ start: 31, now: 31, live: { round: 1, step: 'Build' } })
    expect(work.you).toBe('After 3 kept rounds, or 8 in all')
  })

  it('goes from turn to turn and from step to step, and spends as it does', () => {
    expect(line('building', 1)).toBe('Round 16: Build, turn 19')
    expect(atWork('building', 1).doing!.text).toMatch(/^Edits /)
    expect(line('building', 20)).toBe('Round 16: Checks')
    expect(line('building', 24)).toMatch(/^Round 16: Review, turn/)
    expect(line('building', 26.1)).toBe('Round 16: Measure, run 1')
    expect(line('building', 34)).toBe('Round 16: Measure, run 2')
    expect(line('building', 300)).toBe('Round 16: Verdict')
    const { loop } = after('building', 34)
    expect(loop.live!.costUsd).toBe(16.4)
    expect(loop.rounds.at(-1)!.costUsd).toBe(16.4)
    expect(loop.spentUsd).toBeCloseTo(loop.rounds.reduce((sum, r) => sum + r.costUsd, 0))
  })

  it('goes on by itself once the limit is over, and from the measurement to the sign-off', () => {
    expect(line('limit', 69)).toMatch(/^Agent’s limit reached/)
    const { loop } = after('limit', 71)
    expect(loop).toMatchObject({ state: 'working', live: { round: 16, step: 'Build' } })
    expect(loop.rounds.at(-1)).not.toHaveProperty('paused')
    expect(loop).not.toHaveProperty('waits')
    expect(line('no-agent', 600)).toBe('No agent can work')
    expect(after('confirm', 22).loop).toMatchObject({
      state: 'needs',
      waits: { kind: 'sign-off', signOff: { rounds: [11, 13, 15] } },
    })
  })

  it('leaves alone what no clock moves', () => {
    for (const scene of ['needs', 'budget', 'stopped', 'machine', 'between', 'bring-in'] as const) {
      const loop = loopOf(scene)
      expect(fakeGoalLoopOnClock(loop, NOW + MIN), scene).toEqual(loop)
    }
  })
})
