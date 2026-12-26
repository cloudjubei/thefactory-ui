import type { ProcessLedgerEntry, ProcessRun, ProcessStopAnswer } from 'thefactory-tools/types'
import { describe, expect, it } from 'vitest'

import { processRunAnswers } from './processRunAnswers'

const BY_YOU = { decidedBy: 'person', decidedVia: 'web' } as const

const entry = (stepId: string, override?: object): ProcessLedgerEntry =>
  ({
    id: `${stepId}-entry`,
    stepId,
    iteration: 1,
    status: 'done',
    startedAt: 0,
    override,
  }) as ProcessLedgerEntry

const run = (ledger: ProcessLedgerEntry[], stopAnswers?: ProcessStopAnswer[]): ProcessRun =>
  ({
    id: 'r1',
    scope: { kind: 'project', projectId: 'recipes' },
    plan: {
      steps: [
        { id: 'implement', name: 'Implement', kind: 'agent' },
        { id: 'checks', name: 'Checks', kind: 'check' },
        { id: 'sign-off', name: 'Sign-off', kind: 'gate' },
      ],
    },
    ledger,
    ...(stopAnswers ? { stopAnswers } : {}),
  }) as unknown as ProcessRun

describe('processRunAnswers', () => {
  it('lists every answer of the run newest first, with its step, who gave it and its words', () => {
    const view = processRunAnswers(
      run(
        [
          entry('implement', { choice: 'more-info', at: 1, note: ' Use grams. ', ...BY_YOU }),
          entry('checks'),
          entry('checks', { choice: 'retry', at: 3, decidedBy: 'manager', decidedVia: 'manager' }),
          entry('sign-off', { choice: 'approve', at: 5, note: 'Good now.', ...BY_YOU }),
        ],
        [
          {
            reason: 'gate',
            stepId: 'sign-off',
            entryId: 'sign-off-entry',
            choice: 'approve',
            note: 'Once it is reviewed.',
            at: 4,
            decision: BY_YOU,
          },
          {
            reason: 'budget-spent',
            choice: 'retry',
            note: 'One more hour.',
            at: 2,
            decision: BY_YOU,
          },
        ],
      ),
    )
    expect(view?.summary).toBe('5 answers')
    expect(view?.rows.map((r) => [r.label, r.step, r.decidedBy, r.note])).toEqual([
      ['Approved', 'Sign-off', 'by you · on web', 'Good now.'],
      ['Approval put off', 'Sign-off', 'by you · on web', 'Once it is reviewed.'],
      ['Tried again', 'Checks', 'by the agent manager', undefined],
      ['Tried again', undefined, 'by you · on web', 'One more hour.'],
      ['Answered', 'Implement', 'by you · on web', 'Use grams.'],
    ])
    expect(new Set(view?.rows.map((r) => r.key)).size).toBe(5)
  })

  it('names an update of the base that did not come in as that, wherever it was given', () => {
    const answered = processRunAnswers(
      run(
        [],
        [
          {
            reason: 'step-waiting',
            stepId: 'implement',
            choice: 'update-base',
            note: 'Ours.',
            at: 1,
          },
        ],
      ),
    )
    expect(answered?.rows[0]).toMatchObject({ label: 'Base not brought in', step: 'Implement' })
    expect(answered?.summary).toBe('1 answer')
  })

  it('leaves out what the host answered by itself, and is nothing where no one answered', () => {
    const own = { choice: 'continue', at: 1, byHost: { reason: 'nothing-to-do' } }
    expect(processRunAnswers(run([entry('checks', own), entry('implement')]))).toBeUndefined()
  })

  it('says an answer it has no words for as it was given, and puts one without a time last', () => {
    const view = processRunAnswers(
      run(
        [
          entry('implement', { choice: 'retry', note: 'Go on.', ...BY_YOU }),
          entry('checks', { choice: 'split-in-two', at: 2, ...BY_YOU }),
          entry('sign-off', { choice: 'approve', at: 5, ...BY_YOU }),
        ],
        [{ reason: 'gate', choice: 'ask-later', note: 'Then.', at: 3 } as never],
      ),
    )
    expect(view?.rows.map(({ label, tone, at }) => [label, tone, at])).toEqual([
      ['Approved', 'done', 5],
      ['ask-later', 'empty', 3],
      ['split-in-two', 'empty', 2],
      ['Tried again', expect.any(String), undefined],
    ])
    expect(view?.rows.at(-1)).not.toHaveProperty('at')
  })
})
