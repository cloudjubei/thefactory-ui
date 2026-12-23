import { describe, expect, it } from 'vitest'
import type { ProcessManagerLimits } from 'thefactory-tools/types'

import {
  processManagerRaiseOffer,
  processManagerRaisable,
  processRunManagerRaisable,
  processManagerRaiseDraft,
  processManagerSavesIn,
  processManagerRaiseRows,
  processManagerRaisedLimits,
  stepProcessManagerLimit,
} from './processManagerRaise'
import type { ProcessManagerBudgetView } from './processManagerBudgetViewTypes'

const HOUR = 3_600_000

const budget = (over: Partial<ProcessManagerBudgetView> = {}): ProcessManagerBudgetView => ({
  rows: (['questions', 'turns', 'spendUsd', 'wallClockMs'] as const).map((key) => ({
    key,
    label: key,
    used: '',
    limit: '',
    fraction: 0,
    spent: false,
  })),
  limits: { questions: 5, turns: 20, spendUsd: 10, wallClockMs: 2 * HOUR },
  used: { questions: 5, turns: 12, spendUsd: 1.38, wallClockMs: 26 * 60_000 },
  exhausted: 'questions',
  cost: '$1.38',
  ...over,
})

describe('processManagerRaiseDraft', () => {
  it('starts the form on the limits the manager works to now', () => {
    expect(processManagerRaiseDraft(budget())).toEqual({
      questions: 5,
      turns: 20,
      spendUsd: 10,
      wallClockMs: 2 * HOUR,
    })
  })
})

describe('stepProcessManagerLimit', () => {
  it('steps each limit by its own amount: a question, five turns, $5, half an hour', () => {
    const view = budget()
    const draft = processManagerRaiseDraft(view)
    expect(stepProcessManagerLimit(view, draft, 'questions', 1).questions).toBe(6)
    expect(stepProcessManagerLimit(view, draft, 'turns', 1).turns).toBe(25)
    expect(stepProcessManagerLimit(view, draft, 'spendUsd', 1).spendUsd).toBe(15)
    expect(stepProcessManagerLimit(view, draft, 'wallClockMs', 1).wallClockMs).toBe(2.5 * HOUR)
  })

  it('never lowers a limit below what it is now', () => {
    const view = budget()
    const draft = processManagerRaiseDraft(view)
    expect(stepProcessManagerLimit(view, draft, 'turns', -1).turns).toBe(20)
    const raised = stepProcessManagerLimit(view, draft, 'turns', 1)
    expect(stepProcessManagerLimit(view, raised, 'turns', -1).turns).toBe(20)
  })

  it('never lowers a limit below what the manager already used of it', () => {
    const view = budget({
      limits: { questions: 5, turns: 20, spendUsd: 10, wallClockMs: 2 * HOUR },
      used: { questions: 5, turns: 12, spendUsd: 12.3, wallClockMs: 0 },
    })
    const draft: ProcessManagerLimits = { ...view.limits, spendUsd: 14 }
    expect(stepProcessManagerLimit(view, draft, 'spendUsd', -1).spendUsd).toBe(12.3)
  })

  it('keeps spend to whole cents', () => {
    const view = budget()
    const draft: ProcessManagerLimits = { ...view.limits, spendUsd: 12.3 }
    expect(stepProcessManagerLimit(view, draft, 'spendUsd', 1).spendUsd).toBe(17.3)
  })
})

describe('processManagerRaiseRows', () => {
  it('shows each new value in its unit with what it was and what was used, in the callout’s order', () => {
    const view = budget()
    const draft: ProcessManagerLimits = { ...view.limits, questions: 10 }
    expect(processManagerRaiseRows(view, draft)).toEqual([
      { key: 'questions', label: 'questions', value: '10', hint: 'was 5, used 5', canLower: true },
      { key: 'turns', label: 'turns', value: '20', hint: 'used 12', canLower: false },
      { key: 'spendUsd', label: 'spendUsd', value: '$10', hint: 'used $1.38', canLower: false },
      { key: 'wallClockMs', label: 'wallClockMs', value: '2h', hint: 'used 26m', canLower: false },
    ])
  })
})

describe('processManagerRaisedLimits', () => {
  it('sends only the limits that changed', () => {
    const view = budget()
    expect(processManagerRaisedLimits(view, processManagerRaiseDraft(view))).toEqual({})
    expect(
      processManagerRaisedLimits(view, { ...view.limits, questions: 10, wallClockMs: 3 * HOUR }),
    ).toEqual({ questions: 10, wallClockMs: 3 * HOUR })
  })
})

describe('processManagerSavesIn', () => {
  const names = {
    project: (id: string) => (id === 'web' ? 'Web app' : undefined),
    group: (id: string) => (id === 'factory' ? 'TheFactory' : undefined),
  }

  it('names the run’s project for a project run', () => {
    expect(
      processManagerSavesIn({ scope: { kind: 'project', projectId: 'web' } }, undefined, names),
    ).toBe('Web app')
  })

  it('names the group for a group run’s leg, whatever the leg’s own scope', () => {
    expect(
      processManagerSavesIn({ scope: { kind: 'project', projectId: 'web' } }, 'factory', names),
    ).toBe('TheFactory')
  })

  it('names the group for a run in a group’s scope', () => {
    expect(
      processManagerSavesIn({ scope: { kind: 'group', groupId: 'factory' } }, undefined, names),
    ).toBe('TheFactory')
  })

  it('names nothing when the scope has no name to show', () => {
    expect(
      processManagerSavesIn({ scope: { kind: 'project', projectId: 'gone' } }, undefined, names),
    ).toBeUndefined()
  })
})

describe('processManagerRaisable', () => {
  it.each(['running', 'parked', 'pending'] as const)('offers a raise on a %s run', (status) => {
    expect(processManagerRaisable({ status })).toBe(true)
  })

  it.each(['succeeded', 'failed', 'cancelled'] as const)(
    'offers none once a run or a group run %s, as the host refuses it',
    (status) => {
      expect(processManagerRaisable({ status })).toBe(false)
    },
  )
})

describe('processRunManagerRaisable', () => {
  it('offers a raise on a top-level run until it ends', () => {
    expect(processRunManagerRaisable({ status: 'parked' })).toBe(true)
    expect(processRunManagerRaisable({ status: 'succeeded' })).toBe(false)
  })

  it('offers a raise on a nested or variant run whatever its own status, as the host judges its top-level run', () => {
    expect(processRunManagerRaisable({ status: 'succeeded', parentRunId: 'root' })).toBe(true)
    expect(processRunManagerRaisable({ status: 'running', parentRunId: 'root' })).toBe(true)
  })
})

describe('processManagerRaiseOffer', () => {
  const raise = (error: string | null) => ({
    apply: async () => true,
    applying: false,
    error,
  })

  it('offers Raise limits while the run takes a raise, with the last refusal beside it', () => {
    const live = raise('Not now.')
    expect(processManagerRaiseOffer(live, true)).toEqual({ raise: live, error: 'Not now.' })
    const clean = raise(null)
    expect(processManagerRaiseOffer(clean, true)).toEqual({ raise: clean })
  })

  it('keeps a refusal’s reason in view once the run has ended, with no Raise limits', () => {
    expect(
      processManagerRaiseOffer(
        raise('This run has ended: its manager limits can no longer be raised.'),
        false,
      ),
    ).toEqual({ error: 'This run has ended: its manager limits can no longer be raised.' })
    expect(processManagerRaiseOffer(raise(null), false)).toEqual({})
    expect(processManagerRaiseOffer(undefined, true)).toEqual({})
  })
})
