import type { ProcessRun } from 'thefactory-tools/types'
import { describe, expect, it } from 'vitest'

import type { GroupPlanView } from './groupPlanGateTypes'
import type { GroupSignOffData } from './groupSignOffTypes'
import {
  groupPlanStopKey,
  groupPullRequestsRead,
  groupPlanStops,
  groupSignOffStops,
  groupSignOffStopKey,
  processGroupStopKey,
  processStopRef,
} from './stopKey'

const stop = (park: object, id = 'r1') =>
  processStopRef({
    id,
    park: { reason: 'step-waiting', stepId: 'cook', message: 'm', parkedAt: 1, ...park },
  } as unknown as ProcessRun)!

describe('processStopRef', () => {
  const ask = { kind: 'permission', title: 'Open a.test', detail: 'd', request: { actionId: 'a1' } }

  it('is another stop once the run stopped again, elsewhere, or for another reason', () => {
    const keys = [
      stop({}),
      stop({ parkedAt: 2 }),
      stop({ stepId: 'serve' }),
      stop({ reason: 'gate' }),
      stop({}, 'r2'),
    ].map((one) => one.key)
    expect(new Set(keys).size).toBe(5)
    expect(stop({ parkedAt: 2 }).parkedAt).toBe(2)
  })

  it('is another stop once the agent asks something else at the same time', () => {
    const other = { ...ask, request: { actionId: 'a2' } }
    expect(stop({ ask }).key).not.toBe(stop({ ask: other }).key)
    const words = { kind: 'question', title: 'Which?', detail: 'A or B' }
    expect(stop({ ask: words }).key).not.toBe(stop({ ask: { ...words, detail: 'C or D' } }).key)
    const items = (id: string) => ({ ...words, items: [{ request: { actionId: id } }] })
    expect(stop({ ask: items('i1') }).key).not.toBe(stop({ ask: items('i2') }).key)
  })

  it('is the same stop when its record is read again, handed on or worded anew', () => {
    const again = { ...ask, title: 'Open a.test now', delegatedTo: { topicId: 't1' } }
    expect(stop({ ask }).key).toBe(stop({ ask: again, message: 'reworded' }).key)
    expect(processStopRef({ id: 'r1' })).toBeUndefined()
  })
})

describe('processGroupStopKey', () => {
  const at = (parkedAt: number) =>
    ({
      id: 'g1',
      updatedAt: parkedAt,
      park: { reason: 'leg-failed', legId: 'web', message: '', parkedAt },
    }) as unknown as Parameters<typeof processGroupStopKey>[0]

  it('is another once the group run stopped again, the same while it is only read again', () => {
    expect(processGroupStopKey(at(1))).toBe(processGroupStopKey({ ...at(1) }))
    expect(processGroupStopKey(at(2))).not.toBe(processGroupStopKey(at(1)))
    expect(processGroupStopKey({ id: 'g1' })).toBeUndefined()
  })
})

describe('groupSignOffStopKey', () => {
  const data = (repo: object = {}, over: object = {}) =>
    ({
      groupRunId: 'g1',
      status: 'parked',
      canDecide: true,
      outputs: [],
      repos: [
        {
          legId: 'menu',
          runId: 'r1',
          status: 'at-sign-off',
          branch: 'b',
          pullRequest: { state: 'to-open', files: ['a.ts'] },
          evidence: [],
          ...repo,
        },
      ],
      ...over,
    }) as unknown as GroupSignOffData

  it('changes with a repo’s run, standing or work, never with what is worked on meanwhile', () => {
    const now = groupSignOffStopKey(data())
    expect(groupSignOffStopKey(data({ runId: 'r2' }))).not.toBe(now)
    expect(groupSignOffStopKey(data({ status: 'running' }))).not.toBe(now)
    expect(groupSignOffStopKey(data({ parkedAt: 2 }))).not.toBe(
      groupSignOffStopKey(data({ parkedAt: 1 })),
    )
    expect(
      groupSignOffStopKey(data({ pullRequest: { state: 'to-open', files: ['b.ts'] } })),
    ).not.toBe(now)
    expect(groupSignOffStopKey(data({}, { canDecide: false }))).not.toBe(now)
    expect(groupSignOffStopKey(data({ evidence: [{}] }, { outputs: [{}] }))).toBe(now)
  })
})

describe('groupPullRequestsRead', () => {
  const data = (runId: string, ...pullRequests: object[]) =>
    ({
      groupRunId: 'g1',
      repos: pullRequests.map((pullRequest, at) => ({ legId: `leg-${at}`, runId, pullRequest })),
    }) as unknown as GroupSignOffData
  const open = { state: 'to-open', files: ['a.ts'] }

  it('keeps a decision the same while one repo’s pull request cannot be read, for the same run only', () => {
    const read = groupPullRequestsRead(data('r1', open, open))
    const now = groupSignOffStopKey(data('r1', open, open), read)
    const failed = data('r1', { state: 'unread', error: 'git' }, open)
    const after = groupPullRequestsRead(failed, read)
    expect(groupSignOffStopKey(failed, after)).toBe(now)
    expect(groupSignOffStopKey(failed, groupPullRequestsRead(failed, after))).toBe(now)
    expect(
      groupSignOffStopKey(data('r1', { state: 'to-open', files: ['b.ts'] }, open), after),
    ).not.toBe(now)
    const again = groupPullRequestsRead(data('r2', { state: 'unread' }, open), after)
    expect(again['leg-0']?.pullRequest).toEqual({ state: 'unread' })
  })
})

describe('the stops a group’s decision names', () => {
  const gate = (parkedAt: number) => ({ reason: 'gate', stepId: 'plan-gate', parkedAt })

  it('are each held repo’s, and none of a repo not held', () => {
    const repos = [{ legId: 'be', parkedAt: 4 }, { legId: 'web' }, { legId: 'app', parkedAt: 0 }]
    expect(groupSignOffStops({ repos } as unknown as GroupSignOffData)).toStrictEqual({
      be: 4,
      app: 0,
    })
  })

  it('are each story’s at its plan gate, and none stopped elsewhere', () => {
    const legs = [
      { legId: 'be', park: gate(4) },
      { legId: 'web', park: { ...gate(5), stepId: 'apply-plan' } },
      { legId: 'app' },
    ]
    expect(groupPlanStops({ legs } as unknown as GroupPlanView)).toEqual({ be: 4 })
  })
})

describe('groupPlanStopKey', () => {
  const view = (leg: object = {}) =>
    ({
      groupRunId: 'g1',
      legs: [
        {
          legId: 'menu',
          runId: 'r1',
          status: 'parked',
          standing: 'waiting',
          park: { reason: 'gate', stepId: 'plan-gate', message: 'm' },
          plan: { changeRequests: [], questions: [] },
          ...leg,
        },
      ],
    }) as unknown as GroupPlanView

  it('changes with a plan sent back, planned again or decided, never with an answered question', () => {
    const now = groupPlanStopKey(view())
    expect(groupPlanStopKey(view({ runId: 'r2' }))).not.toBe(now)
    expect(groupPlanStopKey(view({ standing: 'approved' }))).not.toBe(now)
    const again = { reason: 'gate', stepId: 'plan-gate', message: 'm', parkedAt: 9 }
    expect(groupPlanStopKey(view({ park: again }))).not.toBe(now)
    expect(groupPlanStopKey(view({ park: undefined, status: 'running' }))).not.toBe(now)
    expect(groupPlanStopKey(view({ plan: { changeRequests: [{}], questions: [] } }))).not.toBe(now)
    expect(groupPlanStopKey(view({ plan: { changeRequests: [], questions: [{}] } }))).toBe(now)
  })

  it('is the same while a story away from its gate is planned again', () => {
    const held = view()
    const beside = (leg: object) => ({
      ...held,
      legs: [...held.legs, { ...held.legs[0]!, legId: 'guide', park: undefined, ...leg }],
    })
    const now = groupPlanStopKey(beside({ runId: 'r5', status: 'running' }))
    expect(groupPlanStopKey(beside({ runId: 'r6', status: 'succeeded' }))).toBe(now)
    expect(groupPlanStopKey(beside({ park: held.legs[0]!.park }))).not.toBe(now)
  })
})
