import { describe, expect, it } from 'vitest'

import {
  groupPlanDecisions,
  groupPlanDismissal,
  groupPlanDismissible,
  groupPlanLegRows,
  groupPlanMovedBy,
  groupPlanPhase,
  withGroupPlanAnswer,
} from './groupPlanGate'
import type { GroupPlanView } from './groupPlanGateTypes'

const plan = (storyId: string) => ({
  storyId,
  runId: `run-${storyId}`,
  spec: [],
  features: [{ id: 'f1', title: 'F', mark: 'new' as const, changed: [] }],
  questions: [{ id: 'q1', question: 'Keep?', answers: ['Yes', 'No'] }],
  changeRequests: [],
  notReady: [],
})

const leg = (legId: string, projectId: string, status: string, park?: object) => ({
  legId,
  projectId,
  storyId: `${projectId}-story`,
  title: `${projectId} story`,
  runId: `run-${legId}`,
  status,
  standing:
    status === 'succeeded'
      ? 'approved'
      : ['failed', 'cancelled'].includes(status)
        ? 'rejected'
        : 'waiting',
  ...(park ? { park } : {}),
  plan: plan(`${projectId}-story`),
})

const AT_GATE = { parkedAt: 7, reason: 'gate', stepId: 'plan-gate', message: 'Decide' }
const APPLY_FAILED = {
  parkedAt: 7,
  reason: 'step-failed',
  stepId: 'apply-plan',
  message: 'Could not apply',
}

const view = (legs: object[]): GroupPlanView =>
  ({ groupRunId: 'g1', groupId: 'factory', title: 'Dark mode', legs }) as GroupPlanView

describe('groupPlanPhase', () => {
  it('is ready once every story waits at its plan gate', () => {
    expect(
      groupPlanPhase(
        view([leg('a', 'web', 'parked', AT_GATE), leg('b', 'api', 'parked', AT_GATE)]),
      ),
    ).toBe('ready')
  })

  it('is ready once every story still to decide waits at its plan gate, one approved before', () => {
    const partly = view([leg('a', 'web', 'succeeded'), leg('b', 'api', 'parked', AT_GATE)])
    expect(groupPlanPhase(partly)).toBe('ready')
    expect(groupPlanDecisions(groupPlanPhase(partly), undefined).map((d) => d.choice)).toEqual([
      'approve',
      'request-changes',
    ])
    expect(
      groupPlanPhase(
        view([
          leg('a', 'web', 'succeeded'),
          leg('b', 'api', 'parked', AT_GATE),
          leg('c', 'cli', 'running'),
        ]),
      ),
    ).toBe('planning')
  })

  it('is planning while any story still plans', () => {
    expect(
      groupPlanPhase(view([leg('a', 'web', 'parked', AT_GATE), leg('b', 'api', 'running')])),
    ).toBe('planning')
  })

  it('is revising while a planner works a requested change in', () => {
    const asked = {
      ...leg('b', 'api', 'running'),
      plan: { ...plan('api-story'), changeRequests: [{ note: 'Split it', at: 'now' }] },
    }
    expect(groupPlanPhase(view([leg('a', 'web', 'parked', AT_GATE), asked]))).toBe('revising')
    expect(
      groupPlanPhase(
        view([leg('a', 'web', 'parked', AT_GATE), { ...asked, status: 'parked', park: AT_GATE }]),
      ),
    ).toBe('ready')
  })

  it('says a story’s plan could not be applied, before anything starts', () => {
    expect(
      groupPlanPhase(view([leg('a', 'web', 'succeeded'), leg('b', 'api', 'parked', APPLY_FAILED)])),
    ).toBe('apply-failed')
  })

  it('is approved once every plan is applied, and rejected once any ended without it', () => {
    expect(groupPlanPhase(view([leg('a', 'web', 'succeeded'), leg('b', 'api', 'succeeded')]))).toBe(
      'approved',
    )
    expect(groupPlanPhase(view([leg('a', 'web', 'succeeded'), leg('b', 'api', 'running')]))).toBe(
      'planning',
    )
    expect(
      groupPlanPhase(view([leg('a', 'web', 'failed'), leg('b', 'api', 'parked', AT_GATE)])),
    ).toBe('rejected')
  })
})

describe('groupPlanPhase once its group run ended', () => {
  it('is stopped once its group run ended while the plan was decided', () => {
    const ended = { ...view([leg('a', 'web', 'parked', AT_GATE)]), ended: true as const }
    expect(groupPlanPhase(ended)).toBe('stopped')
    expect(groupPlanDecisions(groupPlanPhase(ended), undefined)).toEqual([])
  })

  it('stays rejected once a story’s planning ended without its plan', () => {
    const ended = { ...view([leg('a', 'web', 'cancelled')]), ended: true as const }
    expect(groupPlanPhase(ended)).toBe('rejected')
  })
})

describe('groupPlanDismissible', () => {
  it('is dismissible once its group run ended without the plan going ahead', () => {
    expect(groupPlanDismissible({ ...view([leg('a', 'web', 'cancelled')]), ended: true })).toBe(
      true,
    )
  })

  it('is not while the plan is decided, even rejected before its group run ends', () => {
    expect(groupPlanDismissible(view([leg('a', 'web', 'parked', AT_GATE)]))).toBe(false)
    expect(groupPlanDismissible(view([leg('a', 'web', 'cancelled')]))).toBe(false)
  })
})

describe('groupPlanDismissal', () => {
  it('is kept on the group run, by the group run', () => {
    expect(groupPlanDismissal('g1')).toEqual({ key: 'g1', runId: 'g1', on: 'group-run' })
  })
})

describe('groupPlanDecisions', () => {
  it('offers the group-wide answers once the whole group waits at its gate; Reject is each story’s', () => {
    expect(groupPlanDecisions('ready', undefined).map((d) => d.choice)).toEqual([
      'approve',
      'request-changes',
    ])
    expect(groupPlanDecisions('planning', undefined)).toEqual([])
    expect(groupPlanDecisions('apply-failed', undefined)).toEqual([])
    expect(groupPlanDecisions('rejected', undefined)).toEqual([])
    expect(groupPlanDecisions('ready', 'approve').every((d) => d.disabled)).toBe(true)
  })

  it('offers them on hold only while a story still waits at its gate', () => {
    expect(groupPlanDecisions('held', undefined, true).map((d) => d.choice)).toEqual([
      'approve',
      'request-changes',
    ])
    expect(groupPlanDecisions('held', undefined, false)).toEqual([])
  })
})

describe('groupPlanPhase on hold', () => {
  it('is held while a story’s plan is rejected and the group waits, until its group run ends', () => {
    const held = {
      ...view([leg('a', 'web', 'cancelled'), leg('b', 'api', 'parked', AT_GATE)]),
      held: true as const,
    }
    expect(groupPlanPhase(held)).toBe('held')
    expect(groupPlanPhase({ ...held, ended: true })).toBe('rejected')
  })
})

describe('groupPlanLegRows', () => {
  it('shows every story, in every project, with its project’s name and its plan', () => {
    const rows = groupPlanLegRows(
      view([leg('a', 'web', 'parked', AT_GATE), leg('b', 'api', 'parked', APPLY_FAILED)]),
      { web: 'Web app', api: 'API' },
    )
    expect(rows.map((r) => [r.legId, r.projectName, r.title, r.stopped])).toEqual([
      ['a', 'Web app', 'web story', undefined],
      ['b', 'API', 'api story', 'Could not apply'],
    ])
    expect(rows[0]?.view?.summary).toBe('1 new')
    expect(groupPlanLegRows(view([leg('c', 'cli', 'running')]), {})[0]?.projectName).toBe('cli')
  })

  it('says where each story stands once decided, and what the person can do to it', () => {
    const held = {
      ...view([
        leg('a', 'web', 'cancelled'),
        leg('b', 'api', 'succeeded'),
        leg('c', 'cli', 'parked', AT_GATE),
      ]),
      held: true as const,
    }
    const rows = groupPlanLegRows(held, {}, { action: 'replan', legId: 'a' })
    expect(rows.map((r) => [r.standing, r.standingLabel, r.actions.map((a) => a.action)])).toEqual([
      ['rejected', 'Rejected', ['replan', 'remove']],
      ['approved', 'Approved', ['remove']],
      ['waiting', undefined, ['reject', 'remove']],
    ])
    expect(rows[0]?.actions[0]).toMatchObject({ pending: true, disabled: true })
    expect(rows[2]?.actions[0]).toMatchObject({ pending: false, disabled: true })
  })

  it('reads each feature the plan drafts, field by field, only when the route sent them', () => {
    const drafted = {
      ...leg('a', 'web', 'parked', AT_GATE),
      featureChanges: [
        {
          featureId: 'f1',
          title: 'F',
          mark: 'new',
          fields: [{ field: 'context', after: ['a.ts'] }],
        },
      ],
    }
    const [row, plain] = groupPlanLegRows(view([drafted, leg('b', 'api', 'parked', AT_GATE)]), {})
    expect(row?.changes?.[0]?.fields[0]).toMatchObject({ kind: 'list', label: 'Context files' })
    expect(plain).not.toHaveProperty('changes')
    const { plan: _plan, ...released } = drafted
    expect(groupPlanLegRows(view([released]), {})[0]).not.toHaveProperty('changes')
  })
})

describe('withGroupPlanAnswer', () => {
  it('shows a story’s answer at once, leaving the other stories', () => {
    const before = view([leg('a', 'web', 'parked', AT_GATE), leg('b', 'api', 'parked', AT_GATE)])
    const after = withGroupPlanAnswer(before, 'a', 'q1', 'No')
    expect(after.legs.map((l) => l.plan?.questions[0]?.answer)).toEqual(['No', undefined])
  })
})

describe('groupPlanMovedBy', () => {
  const planned = view([leg('a', 'web', 'parked', AT_GATE), leg('b', 'api', 'running')])

  it('is moved by its own group run or any story’s planning run', () => {
    expect(groupPlanMovedBy(planned, 'g1', { groupRunId: 'g1' })).toBe(true)
    expect(groupPlanMovedBy(planned, 'g1', { runId: 'run-b' })).toBe(true)
  })

  it('is moved by the run a story it does not plan follows', () => {
    const kept = {
      ...view([leg('a', 'web', 'parked', AT_GATE)]),
      keptOutLegs: [
        {
          legId: 'k',
          projectId: 'api',
          storyId: 's',
          title: 'K',
          reason: 'open-run' as const,
          openRunId: 'open-k',
        },
      ],
    }
    expect(groupPlanMovedBy(kept, 'g1', { runId: 'open-k' })).toBe(true)
  })

  it('is not moved by another run, another group, or nothing', () => {
    expect(groupPlanMovedBy(planned, 'g1', { runId: 'run-other' })).toBe(false)
    expect(groupPlanMovedBy(planned, 'g1', { groupRunId: 'g2' })).toBe(false)
    expect(groupPlanMovedBy(undefined, 'g1', { runId: 'run-b' })).toBe(false)
    expect(groupPlanMovedBy(planned, 'g1', null)).toBe(false)
  })
})
