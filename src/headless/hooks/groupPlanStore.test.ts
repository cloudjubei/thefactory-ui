import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  readGroupPlan: vi.fn(),
  readGroupPlanRun: vi.fn(),
  sendGroupPlanDecision: vi.fn(),
}))
vi.mock('../api/groupPlanApi', () => api)
const storyApi = vi.hoisted(() => ({ saveStoryPlanAnswer: vi.fn(), readStoryPlan: vi.fn() }))
vi.mock('../api/storyPlanApi', () => storyApi)

import { GROUP_PLAN_COPY } from '../utils/groupPlanGateConstants'
import { STORY_PLAN_GATE_COPY } from '../utils/storyPlanGateConstants'
import { GroupPlanStore } from './groupPlanStore'

const VIEW = {
  groupRunId: 'g1',
  groupId: 'factory',
  title: 'Dark mode',
  legs: [
    {
      legId: 'a',
      projectId: 'web',
      storyId: 'web-story',
      title: 'Web',
      runId: 'ra',
      status: 'parked',
      plan: {
        storyId: 'web-story',
        runId: 'ra',
        spec: [],
        features: [],
        questions: [{ id: 'q1', question: 'Keep?', answers: ['Yes'] }],
        changeRequests: [],
        notReady: [],
      },
    },
  ],
}

const RUN = {
  legs: [{ id: 'a', projectId: 'web', dependsOn: [] }],
  newProjects: [
    {
      projectId: 'video',
      title: 'Video',
      path: '/work/video',
      scaffoldFrom: 'web',
      remote: 'github',
      groupId: 'factory',
    },
  ],
}

const deferred = <T>() => {
  let resolve!: (v: T) => void
  let reject!: (e: unknown) => void
  const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)))
  return { promise, resolve, reject }
}

beforeEach(() => {
  for (const fn of [...Object.values(api), ...Object.values(storyApi)]) fn.mockReset()
  api.readGroupPlan.mockResolvedValue(VIEW)
  api.readGroupPlanRun.mockResolvedValue(RUN)
})

describe('GroupPlanStore', () => {
  it('reads the group’s plan once for reads asked together', async () => {
    const store = new GroupPlanStore('g1', () => 'web')
    await Promise.all([store.refresh(), store.refresh()])
    expect(api.readGroupPlan).toHaveBeenCalledTimes(1)
    expect(store.getState()).toMatchObject({ view: VIEW, loaded: true })
  })

  it('reads the group run’s legs and new projects with the plan, for its order', async () => {
    const store = new GroupPlanStore('g1', () => 'web')
    await store.refresh()
    expect(api.readGroupPlanRun).toHaveBeenCalledWith('g1')
    expect(store.getState().run).toEqual(RUN)
  })

  it('shows the plan without its order when the group run cannot be read', async () => {
    api.readGroupPlanRun.mockRejectedValue(new Error('gone'))
    const store = new GroupPlanStore('g1', () => 'web')
    await store.refresh()
    expect(store.getState()).toMatchObject({ view: VIEW, loaded: true, error: null })
    expect(store.getState().run).toBeUndefined()
  })

  it('shows a decision at once and sends it once, however often it is pressed', async () => {
    const store = new GroupPlanStore('g1', () => 'mobile')
    await store.refresh()
    const sent = deferred<unknown>()
    api.sendGroupPlanDecision.mockReturnValue(sent.promise)
    const first = store.decide('approve')
    const again = store.decide('approve')
    const other = store.decide('reject')
    expect(store.getState().deciding).toBe('approve')
    sent.resolve(VIEW)
    expect(await first).toBe(true)
    expect(await again).toBe(true)
    expect(await other).toBe(false)
    expect(api.sendGroupPlanDecision).toHaveBeenCalledTimes(1)
    expect(api.sendGroupPlanDecision).toHaveBeenCalledWith('g1', 'approve', undefined, 'mobile', [])
    expect(store.getState().deciding).toBeUndefined()
  })

  it('shows a publishing choice at once and sends the changed ones with the approval only', async () => {
    const planned = {
      projectId: 'video',
      title: 'Video',
      path: '/work/video',
      scaffoldFrom: 'web',
      remote: 'github',
      visibility: 'private',
      license: 'FSL-1.1-ALv2',
      npmAccess: 'none',
      groupId: 'factory',
    }
    api.readGroupPlan.mockResolvedValue({ ...VIEW, newProjects: [planned] })
    api.sendGroupPlanDecision.mockResolvedValue({ ...VIEW, newProjects: [planned] })
    const store = new GroupPlanStore('g1', () => 'web')
    await store.refresh()
    store.choose('video', 'license', 'UNLICENSED')
    store.choose('video', 'visibility', 'public')
    store.choose('ghost', 'license', 'Apache-2.0')
    expect(store.getState().chosen).toEqual({
      video: { visibility: 'public', license: 'UNLICENSED', npmAccess: 'none' },
    })
    await store.decide('request-changes', 'Split it')
    expect(api.sendGroupPlanDecision).toHaveBeenLastCalledWith(
      'g1',
      'request-changes',
      'Split it',
      'web',
      [],
    )
    await store.decide('approve')
    expect(api.sendGroupPlanDecision).toHaveBeenLastCalledWith('g1', 'approve', undefined, 'web', [
      { projectId: 'video', visibility: 'public', license: 'UNLICENSED', npmAccess: 'none' },
    ])
  })

  it('takes a refused decision back, saying so', async () => {
    const store = new GroupPlanStore('g1', () => 'web')
    await store.refresh()
    api.sendGroupPlanDecision.mockRejectedValue(new Error('no'))
    expect(await store.decide('request-changes', 'Split it')).toBe(false)
    expect(store.getState()).toMatchObject({
      deciding: undefined,
      error: GROUP_PLAN_COPY.decideFailed,
    })
  })

  it('shows a story’s answer at once and puts it back when refused', async () => {
    const store = new GroupPlanStore('g1', () => 'web')
    await store.refresh()
    storyApi.saveStoryPlanAnswer.mockRejectedValueOnce(new Error('no'))
    const saving = store.answer('a', 'q1', 'Yes')
    expect(store.getState().view?.legs[0]?.plan?.questions[0]?.answer).toBe('Yes')
    expect(await saving).toBe(false)
    expect(store.getState().view?.legs[0]?.plan?.questions[0]?.answer).toBeUndefined()
    expect(store.getState().error).toBe(STORY_PLAN_GATE_COPY.answerFailed)
    storyApi.saveStoryPlanAnswer.mockResolvedValueOnce({})
    expect(await store.answer('a', 'q1', 'Yes')).toBe(true)
    expect(storyApi.saveStoryPlanAnswer).toHaveBeenLastCalledWith('web', 'web-story', 'q1', 'Yes')
  })
})
