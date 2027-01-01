import { describe, expect, it } from 'vitest'

import { FakeGroupRuns } from './FakeGroupRuns'
import {
  FAKE_LEG_PLANNED_GROUP_RUN,
  FAKE_LEG_PLANNED_PLAN,
  FAKE_NEW_PROJECT_FAILED_GROUP_RUN,
  FAKE_NEW_PROJECT_GROUP_RUN,
  FAKE_NEW_PROJECT_PLAN,
  FAKE_PRODUCT_PROJECT,
  FAKE_PUBLISHING_GROUP_RUN,
} from './fixtures/groupNewProject'
import {
  FAKE_REJECTED_PLAN,
  FAKE_REJECTED_PLAN_GROUP_RUN,
  FAKE_REJECTED_PLAN_GROUP_STORY,
} from './fixtures/groupPlanRejected'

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
      FAKE_REJECTED_PLAN_GROUP_RUN.id,
      FAKE_PUBLISHING_GROUP_RUN.id,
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

  it('plans a library and a part of the product, each with its own publishing', () => {
    const plan = new FakeGroupRuns().plan(FAKE_PUBLISHING_GROUP_RUN.id)!
    expect(
      plan.newProjects!.map((p) => [p.projectId, p.visibility, p.license, p.npmAccess]),
    ).toEqual([
      ['thefactory-video', 'private', 'Apache-2.0', 'public'],
      [FAKE_PRODUCT_PROJECT.projectId, 'private', 'FSL-1.1-ALv2', 'none'],
    ])
  })

  it('takes the publishing chosen with an approval onto the plan, and refuses a project it does not show', () => {
    const fake = new FakeGroupRuns()
    const chosen = {
      projectId: FAKE_PRODUCT_PROJECT.projectId,
      visibility: 'public',
      license: 'UNLICENSED',
      npmAccess: 'restricted',
    } as const
    const view = fake.decide(
      FAKE_PUBLISHING_GROUP_RUN.id,
      { choice: 'approve', newProjects: [chosen] },
      refuse,
    )
    expect(view.newProjects![1]).toMatchObject(chosen)
    expect(fake.plan(FAKE_PUBLISHING_GROUP_RUN.id)!.newProjects![1]).toMatchObject(chosen)
    expect(() =>
      fake.decide(
        FAKE_PUBLISHING_GROUP_RUN.id,
        { choice: 'approve', newProjects: [{ ...chosen, projectId: 'ghost' }] },
        refuse,
      ),
    ).toThrow('400')
    expect(() => fake.decide('nope', { choice: 'approve' }, refuse)).toThrow('404')
    expect(
      fake.decide(FAKE_PUBLISHING_GROUP_RUN.id, { choice: 'reject', newProjects: [] }, refuse)
        .newProjects![1],
    ).toMatchObject(chosen)
  })

  it('lets the person change the publishing of the new project a run was launched with, on its plan and its run', () => {
    const fake = new FakeGroupRuns()
    const id = FAKE_NEW_PROJECT_GROUP_RUN.id
    expect(fake.plan(id)!.newProjects!.map((p) => p.projectId)).toEqual([
      FAKE_NEW_PROJECT_GROUP_RUN.newProjects![0]!.projectId,
    ])
    const chosen = {
      projectId: FAKE_NEW_PROJECT_GROUP_RUN.newProjects![0]!.projectId,
      visibility: 'private',
      license: 'UNLICENSED',
      npmAccess: 'none',
    } as const
    expect(
      fake.decide(id, { choice: 'approve', newProjects: [chosen] }, refuse).newProjects![0],
    ).toMatchObject(chosen)
    expect(fake.run(id)!.newProjects![0]).toMatchObject(chosen)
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

  it('serves a group run whose plan was rejected, ended, and its group story showing it', () => {
    const fake = new FakeGroupRuns()
    expect(fake.plan(FAKE_REJECTED_PLAN_GROUP_RUN.id)).toEqual(FAKE_REJECTED_PLAN)
    const [story] = fake.groupStories([FAKE_REJECTED_PLAN_GROUP_STORY])
    expect(story?.latestRun).toMatchObject({ planning: true, status: 'cancelled' })
    expect(story?.latestRun).not.toHaveProperty('planDismissed')
  })

  it('keeps a dismissal of an ended plan on its run, plan and group story, once', () => {
    const fake = new FakeGroupRuns()
    const run = fake.dismissPlan(FAKE_REJECTED_PLAN_GROUP_RUN.id, refuse, 1000)
    expect(run.planDismissedAt).toBe(1000)
    expect(fake.run(run.id)?.planDismissedAt).toBe(1000)
    expect(fake.plan(run.id)?.planDismissedAt).toBe(1000)
    expect(fake.dismissPlan(run.id, refuse, 2000).planDismissedAt).toBe(1000)
    const [story] = fake.groupStories([FAKE_REJECTED_PLAN_GROUP_STORY])
    expect(story?.latestRun?.planDismissed).toBe(true)
  })

  it('refuses to dismiss a plan still being decided, and a run it does not have', () => {
    const fake = new FakeGroupRuns()
    expect(() => fake.dismissPlan(FAKE_LEG_PLANNED_GROUP_RUN.id, refuse)).toThrow(/^409 /)
    expect(fake.run(FAKE_LEG_PLANNED_GROUP_RUN.id)?.planDismissedAt).toBeUndefined()
    expect(() => fake.dismissPlan('nope', refuse)).toThrow(/^404 /)
  })

  it('leaves a group story with no run of its own as it is', () => {
    const fake = new FakeGroupRuns()
    const bare = { ...FAKE_REJECTED_PLAN_GROUP_STORY, latestRun: undefined }
    expect(fake.groupStories([bare])).toEqual([bare])
  })
})
