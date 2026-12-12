import { describe, expect, it } from 'vitest'

import { GROUP_PLAN_CONFIRM_COPY, GROUP_PLAN_REMOVED_LINES } from './groupPlanGateConstants'
import type { GroupPlanLegView, GroupPlanView } from './groupPlanGateTypes'
import {
  groupPlanAnyAtGate,
  groupPlanLegActions,
  groupPlanLegAtGate,
  groupPlanRemovedRows,
  groupPlanRunApproved,
  withGroupPlanApprovedRun,
  withGroupPlanLegRejected,
  withGroupPlanLegRemoved,
  withGroupPlanLegReplanned,
} from './groupPlanHold'

const AT_GATE = { reason: 'gate', stepId: 'plan-gate', message: 'Decide' }
const APPLY_FAILED = { reason: 'step-failed', stepId: 'apply-plan', message: 'Could not apply' }
const AT = 1_700_000_000_000

const plan = {
  storyId: 's',
  runId: 'r',
  spec: [],
  features: [],
  questions: [],
  changeRequests: [],
  notReady: [],
}

function leg(
  legId: string,
  standing: GroupPlanLegView['standing'],
  more: Partial<GroupPlanLegView> = {},
): GroupPlanLegView {
  return {
    legId,
    projectId: `p-${legId}`,
    storyId: `s-${legId}`,
    title: `Story ${legId}`,
    runId: `run-${legId}`,
    status:
      standing === 'approved' ? 'succeeded' : standing === 'rejected' ? 'cancelled' : 'parked',
    standing,
    ...(standing === 'waiting' ? { park: AT_GATE, plan } : {}),
    ...more,
  }
}

const group = (legs: GroupPlanLegView[], more: Partial<GroupPlanView> = {}): GroupPlanView => ({
  groupRunId: 'g1',
  groupId: 'factory',
  title: 'Dark mode',
  legs,
  ...more,
})

/** a rejected, b approved, c waits at its gate and needs a, d approved and needs c. */
const HELD = group(
  [
    leg('a', 'rejected', {
      removesWith: [
        { legId: 'c', because: 'a' },
        { legId: 'd', because: 'a' },
      ],
    }),
    leg('b', 'approved'),
    leg('c', 'waiting', { removesWith: [{ legId: 'd', because: 'c' }] }),
    leg('d', 'approved'),
  ],
  { held: true, approvedToRun: ['b'] },
)

describe('groupPlanLegAtGate', () => {
  it('is at its gate only when parked at the plan gate', () => {
    expect(groupPlanLegAtGate(leg('a', 'waiting'))).toBe(true)
    expect(groupPlanLegAtGate(leg('a', 'waiting', { park: APPLY_FAILED }))).toBe(false)
    expect(groupPlanLegAtGate(leg('a', 'approved'))).toBe(false)
    expect(groupPlanAnyAtGate(HELD)).toBe(true)
    expect(groupPlanAnyAtGate(group([leg('a', 'rejected')]))).toBe(false)
  })
})

describe('groupPlanLegActions', () => {
  const [a, b, c] = HELD.legs as [GroupPlanLegView, GroupPlanLegView, GroupPlanLegView]

  it('offers Reject at a story’s gate, asked first and naming it', () => {
    const [reject] = groupPlanLegActions(HELD, c, 'held')
    expect(reject).toMatchObject({ action: 'reject', label: 'Reject', pending: false })
    expect(reject?.confirm?.question).toBe(GROUP_PLAN_CONFIRM_COPY.reject.question('Story c'))
    expect(groupPlanLegActions(group([c]), c, 'ready').map((x) => x.action)).toEqual(['reject'])
  })

  it('offers Replan and Remove on a rejected story on hold; Remove names who leaves with it', () => {
    const actions = groupPlanLegActions(HELD, a, 'held')
    expect(actions.map((x) => [x.action, x.confirm !== undefined])).toEqual([
      ['replan', false],
      ['remove', true],
    ])
    expect(actions[1]?.confirm?.lists).toEqual([
      { label: GROUP_PLAN_CONFIRM_COPY.remove.leavesWith, names: ['Story c', 'Story d'] },
    ])
    const alone = groupPlanLegActions(
      group([leg('x', 'rejected')], { held: true }),
      leg('x', 'rejected'),
      'held',
    )
    expect(alone[1]?.confirm?.lists).toEqual([])
  })

  it('offers nothing on an approved story, once ended, or once approved', () => {
    expect(groupPlanLegActions(HELD, b, 'held')).toEqual([])
    expect(groupPlanLegActions({ ...HELD, ended: true }, a, 'rejected')).toEqual([])
    expect(groupPlanLegActions({ ...HELD, approved: { at: AT } }, c, 'held')).toEqual([])
    expect(groupPlanLegActions(group([a]), a, 'rejected')).toEqual([])
  })

  it('holds every action while one goes, the one going pending', () => {
    const acting = { action: 'remove' as const, legId: 'a' }
    const [replan, remove] = groupPlanLegActions(HELD, a, 'held', acting)
    expect([replan?.pending, replan?.disabled, remove?.pending, remove?.disabled]).toEqual([
      false,
      true,
      true,
      true,
    ])
    expect(groupPlanLegActions(HELD, c, 'held', { action: 'remove', legId: 'c' })[0]?.pending).toBe(
      false,
    )
  })
})

describe('groupPlanRunApproved', () => {
  it('offers Run approved legs on hold, naming who starts and who leaves', () => {
    const run = groupPlanRunApproved(HELD)
    expect(run).toMatchObject({ action: 'run-approved', label: 'Run approved legs' })
    expect(run?.confirm?.lists).toEqual([
      { label: GROUP_PLAN_CONFIRM_COPY.runApproved.starts, names: ['Story b'] },
      {
        label: GROUP_PLAN_CONFIRM_COPY.runApproved.leaves,
        names: ['Story a', 'Story c', 'Story d'],
      },
    ])
    expect(groupPlanRunApproved(HELD, { action: 'run-approved' })).toMatchObject({
      pending: true,
      disabled: true,
    })
  })

  it('lists no one leaving when every story starts', () => {
    const all = group([leg('b', 'approved')], { held: true, approvedToRun: ['b'] })
    expect(groupPlanRunApproved(all)?.confirm?.lists).toHaveLength(1)
  })

  it('is absent with none to start, off hold, or once ended', () => {
    expect(groupPlanRunApproved({ ...HELD, approvedToRun: [] })).toBeUndefined()
    expect(groupPlanRunApproved({ ...HELD, held: undefined })).toBeUndefined()
    expect(groupPlanRunApproved({ ...HELD, ended: true })).toBeUndefined()
    const { approvedToRun: _gone, ...unread } = HELD
    expect(groupPlanRunApproved(unread)).toBeUndefined()
  })
})

describe('groupPlanRemovedRows', () => {
  it('says why each story left, naming the one a dependent left with', () => {
    const removed = (
      legId: string,
      reason: 'removed' | 'not-approved' | 'dependency-removed',
      because?: string,
    ) => ({
      legId,
      projectId: `p-${legId}`,
      storyId: `s-${legId}`,
      title: `Story ${legId}`,
      reason,
      ...(because ? { because } : {}),
      at: AT,
    })
    const view = group([leg('b', 'approved')], {
      removedLegs: [
        removed('a', 'removed'),
        removed('c', 'dependency-removed', 'a'),
        removed('d', 'not-approved'),
        removed('e', 'dependency-removed', 'b'),
        removed('f', 'dependency-removed'),
        removed('g', 'dependency-removed', 'ghost'),
      ],
    })
    expect(
      groupPlanRemovedRows(view, { 'p-a': 'Web' }).map((r) => [r.projectName, r.line]),
    ).toEqual([
      ['Web', GROUP_PLAN_REMOVED_LINES.removed],
      ['p-c', GROUP_PLAN_REMOVED_LINES['dependency-removed']('Story a')],
      ['p-d', GROUP_PLAN_REMOVED_LINES['not-approved']],
      ['p-e', GROUP_PLAN_REMOVED_LINES['dependency-removed']('Story b')],
      ['p-f', GROUP_PLAN_REMOVED_LINES.removed],
      ['p-g', GROUP_PLAN_REMOVED_LINES['dependency-removed']('ghost')],
    ])
    expect(groupPlanRemovedRows(group([]), {})).toEqual([])
  })
})

describe('withGroupPlanLegRejected', () => {
  it('shows the story rejected at once, its plan gone, and the group on hold', () => {
    const ready = group([leg('a', 'waiting'), leg('b', 'approved')], { approvedToRun: ['b'] })
    const after = withGroupPlanLegRejected(ready, 'a')
    expect(after.held).toBe(true)
    expect(after.legs[0]).toEqual({
      legId: 'a',
      projectId: 'p-a',
      storyId: 's-a',
      title: 'Story a',
      runId: 'run-a',
      status: 'cancelled',
      standing: 'rejected',
    })
    expect(after.approvedToRun).toEqual(['b'])
    expect(withGroupPlanLegRejected(ready, 'ghost')).toBe(ready)
  })
})

describe('withGroupPlanLegReplanned', () => {
  it('shows the story waiting on its new plan; the hold lifts once none is rejected', () => {
    const after = withGroupPlanLegReplanned(HELD, 'a')
    expect(after.legs[0]).toMatchObject({ status: 'running', standing: 'waiting' })
    expect(after.held).toBeUndefined()
    const twoRejected = group([leg('a', 'rejected'), leg('b', 'rejected')], { held: true })
    expect(withGroupPlanLegReplanned(twoRejected, 'a').held).toBe(true)
  })

  it('keeps every approved story whose needs stay to run', () => {
    expect(withGroupPlanLegReplanned(HELD, 'a').approvedToRun).toEqual(['b'])
    const free = group([leg('a', 'rejected'), leg('b', 'approved')], { held: true })
    expect(withGroupPlanLegReplanned(free, 'a').approvedToRun).toEqual(['b'])
  })
})

describe('withGroupPlanLegRemoved', () => {
  it('takes the story out at once with every story needing it, each kept with why', () => {
    const after = withGroupPlanLegRemoved(HELD, 'a', AT, 'web')
    expect(after.legs.map((l) => l.legId)).toEqual(['b'])
    expect(after.removedLegs).toEqual([
      {
        legId: 'a',
        projectId: 'p-a',
        storyId: 's-a',
        title: 'Story a',
        planningRunId: 'run-a',
        reason: 'removed',
        at: AT,
        decidedBy: 'person',
        decidedVia: 'web',
      },
      expect.objectContaining({ legId: 'c', reason: 'dependency-removed', because: 'a' }),
      expect.objectContaining({ legId: 'd', reason: 'dependency-removed', because: 'a' }),
    ])
    expect(after.held).toBeUndefined()
    expect(after.approvedToRun).toEqual(['b'])
  })

  it('drops the removed stories from what the others take out, and stays on hold while one is rejected', () => {
    const view = group(
      [
        leg('a', 'rejected', { removesWith: [{ legId: 'c', because: 'a' }] }),
        leg('b', 'rejected', { removesWith: [{ legId: 'c', because: 'b' }] }),
        leg('c', 'approved'),
      ],
      { held: true, removedLegs: [] },
    )
    const after = withGroupPlanLegRemoved(view, 'a', AT, 'mobile')
    expect(after.legs.map((l) => [l.legId, l.removesWith])).toEqual([['b', undefined]])
    expect(after.held).toBe(true)
    expect(after.approvedToRun).toEqual([])
  })

  it('ends the group once no story is left', () => {
    const after = withGroupPlanLegRemoved(
      group([leg('a', 'rejected')], { held: true }),
      'a',
      AT,
      'web',
    )
    expect(after).toMatchObject({ legs: [], ended: true })
    expect(after.held).toBeUndefined()
  })

  it('leaves the plan as it was for a story it does not have, and a dependent it no longer has', () => {
    expect(withGroupPlanLegRemoved(HELD, 'ghost', AT, 'web')).toBe(HELD)
    const stale = group(
      [
        leg('a', 'rejected', { removesWith: [{ legId: 'gone', because: 'a' }] }),
        leg('b', 'approved'),
      ],
      { held: true },
    )
    expect(withGroupPlanLegRemoved(stale, 'a', AT, 'web').removedLegs?.map((r) => r.legId)).toEqual(
      ['a'],
    )
  })
})

describe('withGroupPlanApprovedRun', () => {
  it('keeps only the stories that start; the others leave, a dependent naming the story it needs', () => {
    const after = withGroupPlanApprovedRun(HELD, AT, 'desktop')
    expect(after.legs.map((l) => l.legId)).toEqual(['b'])
    expect(after.removedLegs?.map((r) => [r.legId, r.reason, r.because])).toEqual([
      ['a', 'not-approved', undefined],
      ['c', 'not-approved', undefined],
      ['d', 'dependency-removed', 'a'],
    ])
    expect(after.held).toBeUndefined()
    expect(after).not.toHaveProperty('approvedToRun')
  })

  it('names no story for a dependent it cannot trace', () => {
    const view = group([leg('a', 'rejected'), leg('b', 'approved'), leg('d', 'approved')], {
      held: true,
      approvedToRun: ['b'],
    })
    expect(withGroupPlanApprovedRun(view, AT, 'web').removedLegs?.[1]).toMatchObject({ legId: 'd' })
    expect(withGroupPlanApprovedRun(view, AT, 'web').removedLegs?.[1]).not.toHaveProperty('because')
  })

  it('changes nothing off hold or with none to start', () => {
    expect(withGroupPlanApprovedRun({ ...HELD, held: undefined }, AT, 'web').legs).toHaveLength(4)
    const none = { ...HELD, approvedToRun: [] }
    expect(withGroupPlanApprovedRun(none, AT, 'web')).toBe(none)
  })
})
