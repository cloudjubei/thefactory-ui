import { describe, expect, it } from 'vitest'
import { costDetailsView } from './costDetails'
import { goalAgentWork } from './goalLoopAgentWork'
import { GOAL_NOW, goalTally } from './testUtils/goalLoopFakes'

const workOf = (over: Parameters<typeof goalTally>[0] = {}, now = GOAL_NOW) =>
  goalAgentWork(goalTally(over), now)

describe('what an agent did in a loop', () => {
  it('is its time and its cost as a run has them, and its rounds and attempts in words', () => {
    const work = workOf()!
    expect(work.count).toBe('Round 1 · 2 attempts')
    expect(work.facts).toMatchObject({ durationLabel: '3m 12s', costLabel: '$0.15' })
    expect(work.facts.timeDetails?.tools).toEqual([{ label: 'Bash ×31', value: '2m 00s' }])
    expect(costDetailsView(work.facts.cost)?.summary).toContainEqual({
      label: 'At list price',
      value: '≈ $0.15',
    })
    expect(work).not.toHaveProperty('costNote')
  })

  it('counts rounds by their number when there are several, and one attempt as one', () => {
    expect(workOf({ rounds: [1, 2, 4], attempts: 11 })?.count).toBe('3 rounds · 11 attempts')
    expect(workOf({ rounds: [4], attempts: 1 })?.count).toBe('Round 4 · 1 attempt')
  })

  it('goes on with the clock while the agent is at work, and only then', () => {
    const later = GOAL_NOW + 60_000
    expect(workOf({ ticking: true }, later)?.facts.durationLabel).toBe('4m 12s')
    expect(workOf({ ticking: true }, GOAL_NOW - 5)?.facts.durationLabel).toBe('3m 12s')
    expect(workOf({}, later)?.facts.durationLabel).toBe('3m 12s')
  })

  it('counts the attempt at work in its cost, and says that the details do not hold it yet', () => {
    const work = workOf({ ticking: true, usedUsd: 0.21 })!
    expect(work.facts.costLabel).toBe('$0.21')
    expect(work.costNote).toBe('$0.06 of it is the attempt at work, which has no details yet.')
  })

  it('says what of its cost is an estimate, and which part no details are left of', () => {
    const byModel = goalTally().byModel!.map((row) => ({ ...row, listCostUsd: 10.88 }))
    const work = workOf({ usedUsd: 40.1, estimatedUsd: 29.22, listCostUsd: 10.88, byModel })!
    expect(work.facts.costLabel).toBe('about $40.10')
    expect(work.costNote).toBe('$29.22 of it has no details.')
  })

  it('claims no more than is known once the process run of a round is gone', () => {
    expect(workOf({ isPartial: true })?.count).toBe('Round 1 · at least 2 attempts')
    const gone = goalAgentWork(
      {
        ...goalTally({ isPartial: true, attempts: 0, workMs: 0, usedUsd: 3 }),
        byModel: undefined,
        includedTokens: undefined,
        listCostUsd: undefined,
      },
      GOAL_NOW,
    )!
    expect(gone.count).toBe('Round 1')
    expect(gone.facts).toEqual({ costLabel: '$3.00' })
  })

  it('has no cost to show before its first attempt used anything known', () => {
    const begun = goalTally({ ticking: true, attempts: 1, usedUsd: 0 })
    const { byModel: _rows, listCostUsd: _list, includedTokens: _tokens, ...bare } = begun
    expect(goalAgentWork(bare, GOAL_NOW)?.facts).not.toHaveProperty('costLabel')
  })

  it('is nothing for an agent that did nothing', () => {
    expect(goalAgentWork(undefined, GOAL_NOW)).toBeUndefined()
  })
})
