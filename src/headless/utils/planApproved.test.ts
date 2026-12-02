import { describe, expect, it } from 'vitest'

import {
  groupPlanApprovedOf,
  groupPlanShows,
  planApprovedMeta,
  storyPlanApprovedOf,
} from './planApproved'
import { PLAN_APPROVED_LINE } from './planApprovedConstants'
import type { GroupPlanView } from './groupPlanGateTypes'

const at = (n: number) => `at ${n}`
const PLAN = { steps: [{ id: 'plan-gate', kind: 'gate', gateKind: 'plan' }] }
const IMPL = { steps: [{ id: 'build', kind: 'agent' }] }

const planning = (id: string, override?: object) =>
  ({
    id,
    projectId: 'web',
    storyId: 's1',
    status: 'succeeded',
    plan: PLAN,
    input: {},
    ledger: override ? [{ stepId: 'plan-gate', override }] : [],
  }) as never

const implementation = (id: string, status: string, plannedBy?: string, storyId = 's1') =>
  ({
    id,
    projectId: 'web',
    storyId,
    status,
    plan: IMPL,
    input: plannedBy ? { plannedBy } : {},
    ledger: [],
  }) as never

describe('planApprovedMeta', () => {
  it('says who approved and when', () => {
    expect(planApprovedMeta({ at: 3, decidedBy: 'person' }, at)).toBe('by you · at 3')
    expect(planApprovedMeta({ at: 3, decidedBy: 'manager' }, at)).toBe('by the manager · at 3')
  })

  it('leaves out what was not recorded', () => {
    expect(planApprovedMeta({ at: 3 }, at)).toBe('at 3')
    expect(planApprovedMeta({ decidedBy: 'agent' }, at)).toBe('by an agent')
    expect(planApprovedMeta({}, at)).toBe('')
    expect(planApprovedMeta({ at: 3, decidedBy: 'someone' }, at)).toBe('at 3')
    expect(planApprovedMeta(undefined, at)).toBe('')
  })
})

describe('storyPlanApprovedOf', () => {
  const approval = { choice: 'approve', at: 5, decidedBy: 'person', decidedVia: 'web' }

  it('shows the approved plan while the implementation it started runs', () => {
    const runs = [planning('plan-1', approval), implementation('impl-1', 'running', 'plan-1')]
    expect(storyPlanApprovedOf(runs, 's1', at)).toEqual({
      key: 'plan-1',
      line: PLAN_APPROVED_LINE,
      meta: 'by you · at 5',
      runId: 'impl-1',
      projectId: 'web',
      on: 'run',
    })
  })

  it('is gone once the person dismissed it on the implementation run', () => {
    const dismissed = {
      ...(implementation('impl-1', 'running', 'plan-1') as object),
      planApprovedDismissedAt: 9,
    }
    const runs = [planning('plan-1', approval), dismissed as never]
    expect(storyPlanApprovedOf(runs, 's1', at)).toBeUndefined()
  })

  it('keeps showing while the implementation waits on a person', () => {
    const runs = [planning('plan-1', approval), implementation('impl-1', 'parked', 'plan-1')]
    expect(storyPlanApprovedOf(runs, 's1', at)?.runId).toBe('impl-1')
  })

  it('shows without who and when once the planning run is no longer listed', () => {
    const runs = [implementation('impl-1', 'pending', 'plan-gone')]
    expect(storyPlanApprovedOf(runs, 's1', at)).toMatchObject({ key: 'plan-gone', meta: '' })
  })

  it('is gone once the implementation ended', () => {
    for (const status of ['succeeded', 'failed', 'cancelled']) {
      const runs = [planning('plan-1', approval), implementation('impl-1', status, 'plan-1')]
      expect(storyPlanApprovedOf(runs, 's1', at)).toBeUndefined()
    }
  })

  it('is nothing for an implementation not started by a plan, or another story’s', () => {
    expect(storyPlanApprovedOf([implementation('impl-1', 'running')], 's1', at)).toBeUndefined()
    const other = [implementation('impl-2', 'running', 'plan-2', 's2')]
    expect(storyPlanApprovedOf(other, 's1', at)).toBeUndefined()
  })
})

describe('groupPlanApprovedOf', () => {
  const view = (approved?: object): GroupPlanView =>
    ({
      groupRunId: 'g1',
      groupId: 'factory',
      title: 'Dark mode',
      legs: [],
      ...(approved ? { approved } : {}),
    }) as GroupPlanView

  it('shows the group’s approved plan, linking its group run', () => {
    expect(groupPlanApprovedOf(view({ at: 8, decidedBy: 'person' }), at)).toEqual({
      key: 'g1',
      line: PLAN_APPROVED_LINE,
      meta: 'by you · at 8',
      runId: 'g1',
      on: 'group-run',
    })
    expect(groupPlanApprovedOf(view({}), at)?.meta).toBe('')
  })

  it('is gone once the person dismissed it on the group run', () => {
    const dismissed = { ...view({ at: 8 }), planApprovedDismissedAt: 9 }
    expect(groupPlanApprovedOf(dismissed, at)).toBeUndefined()
  })

  it('is nothing while the plan is decided, or before it is read', () => {
    expect(groupPlanApprovedOf(view(), at)).toBeUndefined()
    expect(groupPlanApprovedOf(undefined, at)).toBeUndefined()
  })
})

describe('groupPlanShows', () => {
  it('shows while the group is planned, at any status', () => {
    expect(groupPlanShows({ held: true, planned: false, status: 'running' })).toBe(true)
    expect(groupPlanShows({ held: true, planned: false, status: 'cancelled' })).toBe(true)
  })

  it('shows once approved while its implementation runs, and not after', () => {
    expect(groupPlanShows({ held: false, planned: true, status: 'running' })).toBe(true)
    expect(groupPlanShows({ held: false, planned: true, status: 'parked' })).toBe(true)
    for (const status of ['succeeded', 'failed', 'cancelled']) {
      expect(groupPlanShows({ held: false, planned: true, status })).toBe(false)
    }
  })

  it('is nothing for a group run never planned first', () => {
    expect(groupPlanShows({ held: false, planned: false, status: 'running' })).toBe(false)
  })
})
