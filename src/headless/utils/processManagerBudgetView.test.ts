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
    expect(view.spent).toBeUndefined()
    expect(view.cost).toBe('$0')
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

  it('says which limit it spent, and caps the bar at full', () => {
    const view = processManagerBudgetView(
      run(
        { manager: { limits: { spendUsd: 1 } } },
        { turnCosts: [turn({ cost: { costUsd: 1.5 } })] },
      ),
    )
    expect(view.rows[1]).toMatchObject({ used: '$1.5', limit: '$1', fraction: 1, spent: true })
    expect(view.spent).toBe('Spend used up: every stop now comes to you.')
  })
})
