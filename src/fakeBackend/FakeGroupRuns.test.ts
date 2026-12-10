import { describe, expect, it } from 'vitest'

import { FakeGroupRuns } from './FakeGroupRuns'
import {
  FAKE_LEG_PLANNED_GROUP_RUN,
  FAKE_LEG_PLANNED_PLAN,
  FAKE_NEW_PROJECT_FAILED_GROUP_RUN,
  FAKE_NEW_PROJECT_GROUP_RUN,
  FAKE_NEW_PROJECT_PLAN,
} from './fixtures/groupNewProject'

const refuse = (status: number, message: string): never => {
  throw new Error(`${status} ${message}`)
}

describe('FakeGroupRuns', () => {
  it('serves its group runs and the plan of the one at its plan gate', () => {
    const fake = new FakeGroupRuns()
    expect(fake.run(FAKE_NEW_PROJECT_GROUP_RUN.id)).toEqual(FAKE_NEW_PROJECT_GROUP_RUN)
    expect(fake.plan(FAKE_NEW_PROJECT_GROUP_RUN.id)).toEqual(FAKE_NEW_PROJECT_PLAN)
    expect(fake.plan(FAKE_NEW_PROJECT_FAILED_GROUP_RUN.id)).toBeUndefined()
    expect(fake.run('nope')).toBeUndefined()
  })

  it('lists the group runs of a group, and none of another', () => {
    const fake = new FakeGroupRuns()
    expect(fake.list(FAKE_NEW_PROJECT_GROUP_RUN.groupId).map((r) => r.id)).toEqual([
      FAKE_NEW_PROJECT_GROUP_RUN.id,
      FAKE_NEW_PROJECT_FAILED_GROUP_RUN.id,
      FAKE_LEG_PLANNED_GROUP_RUN.id,
    ])
    expect(fake.list('other')).toEqual([])
  })

  it('serves a run launched with no new project with the one its leg planner planned on its plan', () => {
    const fake = new FakeGroupRuns()
    expect(fake.run(FAKE_LEG_PLANNED_GROUP_RUN.id)?.newProjects).toBeUndefined()
    expect(fake.plan(FAKE_LEG_PLANNED_GROUP_RUN.id)).toMatchObject({
      newProjects: [expect.objectContaining({ projectId: 'thefactory-video' })],
      order: FAKE_LEG_PLANNED_PLAN.order,
    })
  })

  it('creates the new project on Try again, and the legs that wait for nothing start', () => {
    const fake = new FakeGroupRuns()
    const run = fake.resume(
      FAKE_NEW_PROJECT_FAILED_GROUP_RUN.id,
      { choice: 'retry-new-project' },
      refuse,
      1000,
    )
    expect(run.status).toBe('running')
    expect(run.park).toBeUndefined()
    expect(run.newProjects?.[0]).toMatchObject({ createdAt: 1000 })
    expect(run.newProjects?.[0]?.error).toBeUndefined()
    expect(run.legs.map((l) => [l.id, l.status])).toEqual([
      ['leg-video', 'starting'],
      ['leg-tools', 'blocked'],
      ['leg-ui', 'blocked'],
    ])
    expect(fake.run(run.id)).toEqual(run)
  })

  it('stops the group run on Stop', () => {
    const fake = new FakeGroupRuns()
    const run = fake.resume(FAKE_NEW_PROJECT_FAILED_GROUP_RUN.id, { choice: 'abandon' }, refuse)
    expect(run.status).toBe('cancelled')
    expect(run.park).toBeUndefined()
  })

  it('refuses an answer the stop does not offer, a run not stopped and one it does not have', () => {
    const fake = new FakeGroupRuns()
    expect(() =>
      fake.resume(FAKE_NEW_PROJECT_FAILED_GROUP_RUN.id, { choice: 'retry-leg' }, refuse),
    ).toThrow(/^400 /)
    fake.resume(FAKE_NEW_PROJECT_FAILED_GROUP_RUN.id, { choice: 'abandon' }, refuse)
    expect(() =>
      fake.resume(FAKE_NEW_PROJECT_FAILED_GROUP_RUN.id, { choice: 'abandon' }, refuse),
    ).toThrow(/^409 /)
    expect(() => fake.resume('nope', { choice: 'abandon' }, refuse)).toThrow(/^404 /)
  })
})
