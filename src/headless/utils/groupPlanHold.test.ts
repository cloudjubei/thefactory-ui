import { describe, expect, it } from 'vitest'

import { GROUP_PLAN_CONFIRM_COPY, GROUP_PLAN_REMOVED_LINES } from './groupPlanGateConstants'
import { groupPlanPhase } from './groupPlanGate'
import type {
  GroupPlanKeptOutLegView,
  GroupPlanLegView,
  GroupPlanRemovedLegView,
  GroupPlanView,
} from './groupPlanGateTypes'
import {
  groupPlanAnyAtGate,
  groupPlanKeptOutRows,
  groupPlanLegActions,
  groupPlanLegAtGate,
  groupPlanLegsKnown,
  groupPlanRemovedRows,
  groupPlanRunApproved,
  withGroupPlanApprovedRun,
  withGroupPlanLegRejected,
  withGroupPlanLegRemoved,
  withGroupPlanLegReplanned,
  withGroupPlanLegRestored,
} from './groupPlanHold'

const AT_GATE = { parkedAt: 7, reason: 'gate', stepId: 'plan-gate', message: 'Decide' }
const APPLY_FAILED = {
  parkedAt: 7,
  reason: 'step-failed',
  stepId: 'apply-plan',
  message: 'Could not apply',
}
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

function keptOut(
  legId: string,
  reason: GroupPlanKeptOutLegView['reason'],
  more: Partial<GroupPlanKeptOutLegView> = {},
): GroupPlanKeptOutLegView {
  return {
    legId,
    projectId: `p-${legId}`,
    storyId: `s-${legId}`,
    title: `Story ${legId}`,
    reason,
    ...(reason === 'open-run' ? { openRunId: `open-${legId}` } : {}),
    ...more,
  }
}

/** a waits at its gate; k follows its open run and u, already planned, needs k. */
const KEPT = group([leg('a', 'waiting')], {
  keptOutLegs: [
    keptOut('k', 'open-run', { removesWith: [{ legId: 'u', because: 'k' }] }),
    keptOut('u', 'planned'),
  ],
})

describe('groupPlanKeptOutRows', () => {
  it('says why each story is not planned again, with the run it follows', () => {
    const rows = groupPlanKeptOutRows(KEPT, { 'p-k': 'Knowledge' })
    expect(rows.map((r) => [r.projectName, r.title, r.line, r.openRun])).toEqual([
      [
        'Knowledge',
        'Story k',
        'Has a run open: the group follows it',
        { runId: 'open-k', projectId: 'p-k' },
      ],
      ['p-u', 'Story u', 'Already planned: the group builds its plan', undefined],
    ])
    expect(groupPlanKeptOutRows(group([]), {})).toEqual([])
  })

  it('offers Remove while the plan is decided: what it does, who leaves, and what the group waits on', () => {
    const [k, u] = groupPlanKeptOutRows(KEPT, {})
    expect(k?.actions.map((x) => x.action)).toEqual(['remove'])
    expect(k?.actions[0]?.confirm).toMatchObject({
      question:
        'Remove “Story k” from the group? Its run stays open, but the group no longer follows it.',
      lists: [
        { label: GROUP_PLAN_CONFIRM_COPY.remove.leavesWith, names: ['Story u'] },
        { label: GROUP_PLAN_CONFIRM_COPY.remove.waitsOn, names: ['Story a'] },
      ],
    })
    expect(u?.actions[0]?.confirm?.question).toBe(
      'Remove “Story u” from the group? Its plan stays on the story, but it will not run with the group.',
    )
  })

  it('offers Replan too once the run it follows is over', () => {
    const view = group([leg('a', 'waiting')], {
      keptOutLegs: [keptOut('k', 'open-run', { replannable: true })],
    })
    const [row] = groupPlanKeptOutRows(view, {})
    expect(row?.actions.map((x) => [x.action, !!x.confirm])).toEqual([
      ['replan', false],
      ['remove', true],
    ])
    expect(row?.line).toBe('Its run is over and its story is not merged')
  })

  it('asks to remove it as one whose run is over', () => {
    const view = group([leg('a', 'waiting')], {
      keptOutLegs: [keptOut('k', 'open-run', { replannable: true })],
    })
    const [row] = groupPlanKeptOutRows(view, {})
    expect(row?.actions.at(-1)?.confirm?.question).toBe(
      'Remove “Story k” from the group? Its run is over, and its story stays as it is.',
    )
  })

  it('stays listed without buttons once approved or ended, its run still a press away', () => {
    for (const more of [{ approved: { at: AT } }, { ended: true as const }]) {
      const rows = groupPlanKeptOutRows({ ...KEPT, ...more }, {})
      expect(rows.map((r) => r.actions)).toEqual([[], []])
      expect(rows[0]?.openRun).toEqual({ runId: 'open-k', projectId: 'p-k' })
    }
  })

  it('holds its actions while any goes', () => {
    const [k] = groupPlanKeptOutRows(KEPT, {}, { action: 'remove', legId: 'k' })
    expect(k?.actions[0]).toMatchObject({ pending: true, disabled: true })
  })
})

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

  it('offers Reject and Remove at a story’s gate, each asked first, on hold or not', () => {
    const [reject] = groupPlanLegActions(HELD, c, 'held')
    expect(reject).toMatchObject({ action: 'reject', label: 'Reject', pending: false })
    expect(reject?.confirm?.question).toBe(GROUP_PLAN_CONFIRM_COPY.reject.question('Story c'))
    expect(groupPlanLegActions(group([c]), c, 'ready').map((x) => [x.action, !!x.confirm])).toEqual(
      [
        ['reject', true],
        ['remove', true],
      ],
    )
  })

  it('offers Replan and Remove on a rejected story on hold; Remove names who leaves with it', () => {
    const actions = groupPlanLegActions(HELD, a, 'held')
    expect(actions.map((x) => [x.action, x.confirm !== undefined])).toEqual([
      ['replan', false],
      ['remove', true],
    ])
    expect(actions[1]?.confirm?.lists).toEqual([
      { label: GROUP_PLAN_CONFIRM_COPY.remove.leavesWith, names: ['Story c', 'Story d'] },
      { label: GROUP_PLAN_CONFIRM_COPY.remove.starts, names: ['Story b'] },
    ])
    const alone = groupPlanLegActions(
      group([leg('x', 'rejected')], { held: true }),
      leg('x', 'rejected'),
      'held',
    )
    expect(alone[1]?.confirm).toMatchObject({
      question: 'Remove “Story x” from the group?',
      lists: [],
      note: 'No story is left, so the group ends.',
    })
  })

  it('offers only Remove on a story still planned, stopped at its apply, or approved', () => {
    for (const one of [
      leg('p', 'waiting', { status: 'running', park: undefined, plan: undefined }),
      leg('s', 'waiting', { park: APPLY_FAILED }),
      b,
    ]) {
      expect(groupPlanLegActions(group([one, c]), one, 'planning').map((x) => x.action)).toEqual([
        'remove',
      ])
    }
  })

  it('asks what Remove does to a plan still decided, and to an approved one', () => {
    const remove = (one: GroupPlanLegView) =>
      groupPlanLegActions(HELD, one, 'held').find((x) => x.action === 'remove')?.confirm?.question
    expect(remove(c)).toBe(
      'Remove “Story c” from the group? Its planning stops and its plan is not applied.',
    )
    expect(remove(b)).toBe(
      'Remove “Story b” from the group? Its approved plan stays on the story, but it will not run with the group.',
    )
  })

  it('names the stories that then start, when every story left is approved', () => {
    const [waiting, approved] = [leg('w', 'waiting'), leg('x', 'approved')]
    const kept = keptOut('k', 'planned')
    const view = group([waiting, approved], { keptOutLegs: [kept] })
    const remove = groupPlanLegActions(view, waiting, 'planning').find((x) => x.action === 'remove')
    expect(remove?.confirm?.lists).toEqual([
      { label: GROUP_PLAN_CONFIRM_COPY.remove.starts, names: ['Story x', 'Story k'] },
    ])
    expect(remove?.confirm).not.toHaveProperty('note')
  })

  it('names the plans the group still waits on, when some are left', () => {
    const [confirm] = groupPlanLegActions(HELD, b, 'held').map((x) => x.confirm)
    expect(confirm?.lists).toEqual([
      { label: GROUP_PLAN_CONFIRM_COPY.remove.waitsOn, names: ['Story a', 'Story c'] },
    ])
  })

  it('offers nothing once ended, once approved, or on a rejected story off hold', () => {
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

describe('a group left with only rejected stories', () => {
  const ENDS = 'Only rejected stories are left, so the group ends.'
  const left = (holds: boolean) =>
    group([leg('a', 'rejected', holds ? { holdsGroup: true } : {}), leg('b', 'approved')], {
      held: true,
      approvedToRun: ['b'],
    })
  const confirmOf = (view: GroupPlanView, legId: string, action: string) =>
    groupPlanLegActions(view, view.legs.find((l) => l.legId === legId)!, groupPlanPhase(view)).find(
      (x) => x.action === action,
    )?.confirm

  it('says removing the last other story ends it, and shows it ended', () => {
    expect(confirmOf(left(false), 'b', 'remove')).toMatchObject({ lists: [], note: ENDS })
    const after = withGroupPlanLegRemoved(left(false), 'b', AT, 'web')
    expect(after.ended).toBe(true)
    expect(after.held).toBeUndefined()
    expect(after).not.toHaveProperty('approvedToRun')
    expect(after.legs.flatMap((l) => groupPlanLegActions(after, l, groupPlanPhase(after)))).toEqual(
      [],
    )
  })

  it('keeps it held while a rejected story holds the group', () => {
    const confirm = confirmOf(left(true), 'b', 'remove')
    expect(confirm).not.toHaveProperty('note')
    expect(confirm?.lists).toEqual([
      { label: GROUP_PLAN_CONFIRM_COPY.remove.waitsOn, names: ['Story a'] },
    ])
    const after = withGroupPlanLegRemoved(left(true), 'b', AT, 'web')
    expect(after.ended).toBeUndefined()
    expect(after.held).toBe(true)
  })

  it('says rejecting the last plan not rejected ends it, and shows it ended', () => {
    const last = group([leg('a', 'rejected'), leg('c', 'waiting')], { held: true })
    expect(confirmOf(last, 'c', 'reject')).toMatchObject({
      question: 'Reject the plan for “Story c”?',
      note: 'Every story’s plan is then rejected, so the group ends.',
    })
    expect(withGroupPlanLegRejected(last, 'c')).toMatchObject({ ended: true })
    const alone = group([leg('c', 'waiting')])
    expect(confirmOf(alone, 'c', 'reject')?.note).toBeDefined()
  })

  it('says the group waits when another story, or one that holds it, is left', () => {
    const waits = GROUP_PLAN_CONFIRM_COPY.reject.question('Story c')
    for (const other of [
      leg('b', 'approved'),
      leg('b', 'waiting'),
      leg('a', 'rejected', { holdsGroup: true }),
    ]) {
      const view = group([other, leg('c', 'waiting')], { held: true })
      expect(confirmOf(view, 'c', 'reject')).toMatchObject({ question: waits })
      expect(confirmOf(view, 'c', 'reject')).not.toHaveProperty('note')
      expect(withGroupPlanLegRejected(view, 'c')).toMatchObject({ held: true })
    }
    const kept = group([leg('c', 'waiting')], { keptOutLegs: [keptOut('k', 'planned')] })
    expect(confirmOf(kept, 'c', 'reject')).not.toHaveProperty('note')
    expect(withGroupPlanLegRejected(kept, 'c').ended).toBeUndefined()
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

describe('groupPlanRemovedRows — Bring back', () => {
  const out = (legId: string, more: Partial<GroupPlanRemovedLegView> = {}) => ({
    legId,
    projectId: `p-${legId}`,
    storyId: `s-${legId}`,
    title: `Story ${legId}`,
    reason: 'removed' as const,
    at: AT,
    ...more,
  })
  const view = group([leg('a', 'waiting')], {
    removedLegs: [
      out('b', { restorable: true, restoresWith: ['c'] }),
      out('c', { reason: 'dependency-removed', because: 'b' }),
    ],
  })

  it('offers it only on a story the host can bring back, at once', () => {
    expect(
      groupPlanRemovedRows(view, {}).map((r) => r.actions.map((x) => [x.label, !!x.confirm])),
    ).toEqual([[['Bring back', false]], []])
  })

  it('is pending while it goes, and held while another action does', () => {
    const [b] = groupPlanRemovedRows(view, {}, { action: 'restore', legId: 'b' })
    expect(b?.actions[0]).toMatchObject({ pending: true, disabled: true })
    const [held] = groupPlanRemovedRows(view, {}, { action: 'reject', legId: 'a' })
    expect(held?.actions[0]).toMatchObject({ pending: false, disabled: true })
  })

  it('offers none once the plan is approved or ended', () => {
    for (const more of [{ approved: { at: AT } }, { ended: true as const }]) {
      expect(groupPlanRemovedRows({ ...view, ...more }, {}).flatMap((r) => r.actions)).toEqual([])
    }
  })
})

describe('withGroupPlanLegRestored', () => {
  const kept = keptOut('k', 'open-run')
  const before = group(
    [
      leg('a', 'waiting', { removesWith: [{ legId: 'b', because: 'a' }] }),
      leg('b', 'approved'),
      leg('c', 'waiting'),
    ],
    { keptOutLegs: [kept] },
  )
  const brought = (from: GroupPlanView, legId: string, restoresWith: string[] = []) => ({
    ...from,
    removedLegs: from.removedLegs?.map((r) =>
      r.legId === legId ? { ...r, restorable: true as const, restoresWith } : r,
    ),
  })

  it('brings the story back planned anew, with the ones that left with it as they stood', () => {
    const out = brought(withGroupPlanLegRemoved(before, 'a', AT, 'web'), 'a', ['b'])
    const after = withGroupPlanLegRestored(out, 'a', groupPlanLegsKnown(before))
    expect(after.legs.map((l) => [l.legId, l.status, l.standing])).toEqual([
      ['c', 'parked', 'waiting'],
      ['a', 'running', 'waiting'],
      ['b', 'succeeded', 'approved'],
    ])
    expect(after.legs[1]).not.toHaveProperty('plan')
    expect(after.removedLegs).toEqual([])
  })

  it('brings a story the group does not plan back where it was', () => {
    const out = brought(withGroupPlanLegRemoved(before, 'k', AT, 'web'), 'k')
    expect(out.keptOutLegs).toEqual([])
    const after = withGroupPlanLegRestored(out, 'k', groupPlanLegsKnown(before))
    expect(after.keptOutLegs).toEqual([kept])
    expect(after.removedLegs).toEqual([])
  })

  it('puts the group back on hold with a rejected story', () => {
    const held = group([leg('a', 'rejected'), leg('b', 'approved')], { held: true })
    const out = brought(withGroupPlanLegRemoved(held, 'a', AT, 'web'), 'a')
    expect(out.held).toBeUndefined()
    const after = withGroupPlanLegRestored(out, 'a', groupPlanLegsKnown(held))
    expect(after).toMatchObject({ held: true, approvedToRun: ['b'] })
  })

  it('takes a planned story it never saw as planned anew, and leaves one it cannot place for the host', () => {
    const out = brought(withGroupPlanLegRemoved(before, 'a', AT, 'web'), 'a', ['b'])
    expect(withGroupPlanLegRestored(out, 'a').legs.map((l) => [l.legId, l.standing])).toEqual([
      ['c', 'waiting'],
      ['a', 'waiting'],
      ['b', 'waiting'],
    ])
    const gone = brought(withGroupPlanLegRemoved(before, 'k', AT, 'web'), 'k')
    expect(withGroupPlanLegRestored(gone, 'k')).toEqual(gone)
    expect(withGroupPlanLegRestored(before, 'ghost')).toBe(before)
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
    const twoRejected = group([leg('a', 'rejected', { holdsGroup: true }), leg('b', 'rejected')], {
      held: true,
    })
    const planned = withGroupPlanLegReplanned(twoRejected, 'a')
    expect(planned.held).toBe(true)
    expect(planned.legs[0]).not.toHaveProperty('holdsGroup')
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

  it('drops the removed stories from what the others take out, and stays on hold with a rejected story that holds the group', () => {
    const view = group(
      [
        leg('a', 'rejected', { removesWith: [{ legId: 'c', because: 'a' }] }),
        leg('b', 'rejected', {
          removesWith: [{ legId: 'c', because: 'b' }],
          holdsGroup: true,
        }),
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

describe('the plan with stories it does not plan', () => {
  it('removes one at once with the ones that need it, and drops it from what others take out', () => {
    const after = withGroupPlanLegRemoved(KEPT, 'k', AT, 'web')
    expect(after.legs.map((l) => l.legId)).toEqual(['a'])
    expect(after.keptOutLegs).toEqual([])
    expect(after.removedLegs?.map((r) => [r.legId, r.reason, r.planningRunId])).toEqual([
      ['k', 'removed', undefined],
      ['u', 'dependency-removed', undefined],
    ])
  })

  it('goes on approved, not ended, when the last planned story leaves', () => {
    const after = withGroupPlanLegRemoved(KEPT, 'a', AT, 'web')
    expect(after.ended).toBeUndefined()
    expect(groupPlanPhase(after)).toBe('approved')
    expect(after.approvedToRun).toEqual(['k', 'u'])
  })

  it('shows the plan approved, the hold off, once the one still decided leaves', () => {
    const view = group([leg('a', 'waiting'), leg('b', 'approved')])
    const after = withGroupPlanLegRemoved(view, 'a', AT, 'web')
    expect(groupPlanPhase(after)).toBe('approved')
    expect(after.held).toBeUndefined()
    expect(groupPlanPhase(withGroupPlanLegRemoved(view, 'b', AT, 'web'))).toBe('ready')
  })

  it('plans one again at once: it moves to the stories being planned', () => {
    const after = withGroupPlanLegReplanned(KEPT, 'k')
    expect(after.keptOutLegs?.map((k) => k.legId)).toEqual(['u'])
    expect(after.legs[1]).toMatchObject({ legId: 'k', status: 'running', standing: 'waiting' })
    expect(after.legs[1]?.removesWith).toEqual([{ legId: 'u', because: 'k' }])
  })

  it('names them in Run approved legs, starting or leaving with the story they need', () => {
    const view = group(
      [leg('a', 'rejected', { removesWith: [{ legId: 'u', because: 'a' }] }), leg('b', 'approved')],
      {
        held: true,
        approvedToRun: ['b', 'k'],
        keptOutLegs: [keptOut('k', 'planned'), keptOut('u', 'planned')],
      },
    )
    expect(groupPlanRunApproved(view)?.confirm?.lists.map((l) => l.names)).toEqual([
      ['Story b', 'Story k'],
      ['Story a', 'Story u'],
    ])
    const after = withGroupPlanApprovedRun(view, AT, 'web')
    expect(after.keptOutLegs?.map((k) => k.legId)).toEqual(['k'])
    expect(after.removedLegs?.map((r) => [r.legId, r.reason, r.because])).toEqual([
      ['a', 'not-approved', undefined],
      ['u', 'dependency-removed', 'a'],
    ])
  })
})
