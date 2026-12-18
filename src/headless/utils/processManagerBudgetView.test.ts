import { describe, expect, it } from 'vitest'
import type { ProcessRun, ProcessRunManager } from 'thefactory-tools/types'

import { processManagerBudgetView } from './processManagerBudgetView'

function run(input: Record<string, unknown> = {}, manager?: ProcessRunManager): ProcessRun {
  return {
    id: 'run-1',
    projectId: 'p',
    scope: { kind: 'project', projectId: 'p' },
    title: 'Story',
    plan: {
      definitionId: 'd',
      definitionScope: 'global',
      definitionVersion: 1,
      name: 'd',
      frozenAt: 0,
      steps: [],
      loops: [],
    },
    status: 'running',
    input,
    loopCounts: {},
    ledger: [],
    startedAt: 0,
    updatedAt: 0,
    ...(manager ? { manager } : {}),
  }
}

const turn = (over: Record<string, unknown> = {}) => ({
  runId: 'run-1',
  parkedAt: 1,
  turnStartedAt: 1,
  from: 0,
  to: 15 * 60_000,
  ...over,
})

describe('processManagerBudgetView', () => {
  it('shows nothing used of the default limits before its first turn', () => {
    const view = processManagerBudgetView(run())
    expect(view.rows).toEqual([
      { key: 'turns', label: 'Turns', used: '0', limit: '20', fraction: 0, spent: false },
      { key: 'spendUsd', label: 'Spend', used: '$0', limit: '$10', fraction: 0, spent: false },
      { key: 'wallClockMs', label: 'Time', used: '0m', limit: '2h', fraction: 0, spent: false },
      { key: 'questions', label: 'Questions', used: '0', limit: '5', fraction: 0, spent: false },
    ])
    expect(view.exhausted).toBeUndefined()
    expect(view.handedOver).toBeUndefined()
    expect(view.cost).toBe('$0')
    expect(view.limits).toEqual({
      turns: 20,
      spendUsd: 10,
      wallClockMs: 2 * 3_600_000,
      questions: 5,
    })
    expect(view.used).toEqual({ turns: 0, spendUsd: 0, wallClockMs: 0, questions: 0 })
  })

  it('reads what its turns used against the limits its launch froze', () => {
    const view = processManagerBudgetView(
      run(
        { manager: { limits: { turns: 4, spendUsd: 2, wallClockMs: 60 * 60_000, questions: 2 } } },
        { turnCosts: [turn({ cost: { costUsd: 0.5 } }), turn()], questions: 1 },
      ),
    )
    expect(view.rows.map((r) => [r.used, r.limit, r.fraction, r.spent])).toEqual([
      ['2', '4', 0.5, false],
      ['$0.5', '$2', 0.25, false],
      ['30m', '1h', 0.5, false],
      ['1', '2', 0.5, false],
    ])
    expect(view.cost).toBe('$0.5')
  })

  it('puts the used-up limit first, caps its bar at full and says why it handed over', () => {
    const view = processManagerBudgetView(
      run({ manager: { limits: { questions: 5 } } }, { turnCosts: [turn()], questions: 5 }),
    )
    expect(view.rows.map((r) => r.key)).toEqual(['questions', 'turns', 'spendUsd', 'wallClockMs'])
    expect(view.rows[0]).toMatchObject({ used: '5', limit: '5', fraction: 1, spent: true })
    expect(view.exhausted).toBe('questions')
    expect(view.handedOver).toBe('Handed to you: its 5 questions are used up.')
  })

  it('says each kind of limit it used up in its own words', () => {
    const spent = (limits: Record<string, number>, manager: ProcessRunManager) =>
      processManagerBudgetView(run({ manager: { limits } }, manager)).handedOver
    expect(spent({ questions: 1 }, { questions: 1 })).toBe(
      'Handed to you: its 1 question is used up.',
    )
    expect(spent({ turns: 2 }, { turnCosts: [turn(), turn()] })).toBe(
      'Handed to you: its 2 turns are used up.',
    )
    expect(spent({ spendUsd: 1 }, { turnCosts: [turn({ cost: { costUsd: 1.5 } })] })).toBe(
      'Handed to you: its $1 budget is used up.',
    )
    expect(spent({ wallClockMs: 10 * 60_000 }, { turnCosts: [turn()] })).toBe(
      'Handed to you: its 10m of time is used up.',
    )
  })

  it('shows limits raised on the page over the ones the run still holds, never lower', () => {
    const view = processManagerBudgetView(
      run({ manager: { limits: { questions: 5, turns: 20 } } }, { questions: 5 }),
      { questions: 10, turns: 15 },
    )
    expect(view.limits).toMatchObject({ questions: 10, turns: 20 })
    expect(view.exhausted).toBeUndefined()
    expect(view.handedOver).toBeUndefined()
    expect(view.rows.find((r) => r.key === 'questions')).toMatchObject({
      used: '5',
      limit: '10',
      fraction: 0.5,
      spent: false,
    })
  })
})
