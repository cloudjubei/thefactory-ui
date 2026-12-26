import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  readGroupPlan: vi.fn(),
  readGroupPlanRun: vi.fn(),
  sendGroupPlanDecision: vi.fn(),
  replanGroupPlanLeg: vi.fn(),
  removeGroupPlanLeg: vi.fn(),
  restoreGroupPlanLeg: vi.fn(),
  runApprovedGroupPlanLegs: vi.fn(),
}))
vi.mock('../api/groupPlanApi', () => api)
const storyApi = vi.hoisted(() => ({ saveStoryPlanAnswer: vi.fn(), readStoryPlan: vi.fn() }))
vi.mock('../api/storyPlanApi', () => storyApi)

import { GROUP_PLAN_COPY } from '../utils/groupPlanGateConstants'
import { STORY_PLAN_GATE_COPY } from '../utils/storyPlanGateConstants'
import { GroupPlanStore } from './groupPlanStore'

/** The plan gates the person saw as they pressed. */
const STOPS = { a: 7 }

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
    const first = store.decide('approve', undefined, STOPS)
    const again = store.decide('approve', undefined, STOPS)
    const other = store.reject('a', undefined, STOPS)
    expect(store.getState().deciding).toBe('approve')
    sent.resolve(VIEW)
    expect(await first).toBe(true)
    expect(await again).toBe(true)
    expect(await other).toBe(false)
    expect(api.sendGroupPlanDecision).toHaveBeenCalledTimes(1)
    expect(api.sendGroupPlanDecision).toHaveBeenCalledWith('g1', {
      choice: 'approve',
      note: undefined,
      decidedVia: 'mobile',
      newProjects: [],
      stops: STOPS,
    })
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
    await store.decide('request-changes', 'Split it', STOPS)
    expect(api.sendGroupPlanDecision).toHaveBeenLastCalledWith('g1', {
      choice: 'request-changes',
      note: 'Split it',
      decidedVia: 'web',
      newProjects: [],
      stops: STOPS,
    })
    await store.decide('approve', undefined, STOPS)
    expect(api.sendGroupPlanDecision).toHaveBeenLastCalledWith('g1', {
      choice: 'approve',
      note: undefined,
      decidedVia: 'web',
      newProjects: [
        { projectId: 'video', visibility: 'public', license: 'UNLICENSED', npmAccess: 'none' },
      ],
      stops: STOPS,
    })
  })

  it('takes a refused decision back, saying so', async () => {
    const store = new GroupPlanStore('g1', () => 'web')
    await store.refresh()
    api.sendGroupPlanDecision.mockRejectedValue({})
    expect(await store.decide('request-changes', 'Split it', STOPS)).toBe(false)
    expect(store.getState()).toMatchObject({
      deciding: undefined,
      error: GROUP_PLAN_COPY.decideFailed,
    })
  })

  it.each([
    [
      'a decision',
      'sendGroupPlanDecision',
      (store: GroupPlanStore) => store.decide('approve', undefined, STOPS),
    ],
    ['an action', 'replanGroupPlanLeg', (store: GroupPlanStore) => store.replan('a')],
  ] as const)(
    'says why the host refused %s for an earlier plan, and shows the plan as it is now',
    async (_, route, act) => {
      const store = new GroupPlanStore('g1', () => 'web')
      await store.refresh()
      const now = { ...VIEW, title: 'Dark mode, planned again' }
      api.readGroupPlan.mockResolvedValue(now)
      api[route].mockRejectedValue({
        isAxiosError: true,
        response: { status: 409, data: { error: 'The plan changed.', code: 'stop-moved-on' } },
      })
      expect(await act(store)).toBe(false)
      const { view, deciding, acting, error } = store.getState()
      expect({ view, deciding, acting, error }).toEqual({
        view: now,
        deciding: undefined,
        acting: undefined,
        error: 'The plan changed.',
      })
    },
  )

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

  const gate = { reason: 'gate', stepId: 'plan-gate', message: 'Decide' }
  const HELD = {
    groupRunId: 'g1',
    groupId: 'factory',
    title: 'Dark mode',
    held: true as const,
    approvedToRun: ['b'],
    legs: [
      {
        legId: 'a',
        projectId: 'web',
        storyId: 'web-story',
        title: 'Web',
        runId: 'ra',
        status: 'cancelled',
        standing: 'rejected',
        removesWith: [{ legId: 'c', because: 'a' }],
      },
      {
        legId: 'b',
        projectId: 'api',
        storyId: 'api-story',
        title: 'API',
        runId: 'rb',
        status: 'succeeded',
        standing: 'approved',
      },
      {
        legId: 'c',
        projectId: 'cli',
        storyId: 'cli-story',
        title: 'CLI',
        runId: 'rc',
        status: 'parked',
        standing: 'waiting',
        park: gate,
      },
    ],
  }

  it('rejects one story at once, naming it, and sends it once however often it is pressed', async () => {
    api.readGroupPlan.mockResolvedValue({
      ...HELD,
      held: undefined,
      legs: HELD.legs.map((l) => ({ ...l, status: 'parked', standing: 'waiting', park: gate })),
    })
    const store = new GroupPlanStore('g1', () => 'desktop')
    await store.refresh()
    const sent = deferred<unknown>()
    api.sendGroupPlanDecision.mockReturnValue(sent.promise)
    const first = store.reject('a', undefined, STOPS)
    const again = store.reject('a', undefined, STOPS)
    expect(await store.replan('a')).toBe(false)
    expect(store.getState().view).toMatchObject({ held: true })
    expect(store.getState().view?.legs[0]).toMatchObject({ standing: 'rejected' })
    expect(store.getState().acting).toEqual({ action: 'reject', legId: 'a' })
    sent.resolve(HELD)
    expect(await first).toBe(true)
    expect(await again).toBe(true)
    expect(api.sendGroupPlanDecision).toHaveBeenCalledTimes(1)
    expect(api.sendGroupPlanDecision).toHaveBeenCalledWith('g1', {
      choice: 'reject',
      note: undefined,
      decidedVia: 'desktop',
      newProjects: [],
      stops: STOPS,
      legId: 'a',
    })
    expect(store.getState()).toMatchObject({ view: HELD, acting: undefined })
  })

  it('replans a rejected story at once and shows the plan the host answers', async () => {
    api.readGroupPlan.mockResolvedValue(HELD)
    const store = new GroupPlanStore('g1', () => 'web')
    await store.refresh()
    const answered = { ...HELD, held: undefined }
    api.replanGroupPlanLeg.mockResolvedValue(answered)
    const going = store.replan('a')
    expect(store.getState().view?.legs[0]).toMatchObject({ standing: 'waiting' })
    expect(store.getState().view?.held).toBeUndefined()
    expect(await going).toBe(true)
    expect(api.replanGroupPlanLeg).toHaveBeenCalledWith('g1', 'a')
    expect(store.getState().view).toBe(answered)
  })

  it('removes a story with the ones that need it at once, and puts them back with why when refused', async () => {
    api.readGroupPlan.mockResolvedValue(HELD)
    const store = new GroupPlanStore('g1', () => 'mobile')
    await store.refresh()
    const sent = deferred<unknown>()
    api.removeGroupPlanLeg.mockReturnValue(sent.promise)
    const going = store.remove('a', STOPS)
    expect(store.getState().view?.legs.map((l) => l.legId)).toEqual(['b'])
    expect(store.getState().view?.removedLegs?.map((r) => [r.legId, r.reason])).toEqual([
      ['a', 'removed'],
      ['c', 'dependency-removed'],
    ])
    sent.reject({
      isAxiosError: true,
      response: { status: 400, data: { error: 'This group run has ended.' } },
    })
    expect(await going).toBe(false)
    expect(api.removeGroupPlanLeg).toHaveBeenCalledWith('g1', 'a', 'mobile', STOPS)
    expect(store.getState()).toMatchObject({
      view: HELD,
      acting: undefined,
      error: 'This group run has ended.',
    })
  })

  it('brings a removed story back at once as it stood, and takes it back out with why when refused', async () => {
    api.readGroupPlan.mockResolvedValue(HELD)
    const store = new GroupPlanStore('g1', () => 'desktop')
    await store.refresh()
    const out = {
      ...HELD,
      legs: HELD.legs.filter((l) => l.legId !== 'b'),
      removedLegs: [
        {
          legId: 'b',
          projectId: 'b',
          storyId: 'b',
          title: 'B',
          planningRunId: 'rb',
          reason: 'removed',
          at: 1,
          restorable: true,
        },
      ],
    }
    api.removeGroupPlanLeg.mockResolvedValueOnce(out)
    await store.remove('b', STOPS)
    const sent = deferred<unknown>()
    api.restoreGroupPlanLeg.mockReturnValue(sent.promise)
    const going = store.act('restore', 'b', STOPS)
    expect(store.getState().acting).toEqual({ action: 'restore', legId: 'b' })
    expect(store.getState().view?.legs.find((l) => l.legId === 'b')?.standing).toBe('approved')
    expect(store.getState().view?.removedLegs).toEqual([])
    sent.reject({
      isAxiosError: true,
      response: { status: 400, data: { error: 'The story it needs is out.' } },
    })
    expect(await going).toBe(false)
    expect(api.restoreGroupPlanLeg).toHaveBeenCalledWith('g1', 'b', 'desktop')
    expect(store.getState()).toMatchObject({ view: out, error: 'The story it needs is out.' })
  })

  it('runs the approved stories at once, the others leaving, and says why it was refused', async () => {
    api.readGroupPlan.mockResolvedValue(HELD)
    const store = new GroupPlanStore('g1', () => 'web')
    await store.refresh()
    api.runApprovedGroupPlanLegs.mockRejectedValueOnce(new Error('nope'))
    const going = store.runApproved(STOPS)
    expect(store.getState().view?.legs.map((l) => l.legId)).toEqual(['b'])
    expect(store.getState().view?.held).toBeUndefined()
    expect(await going).toBe(false)
    expect(store.getState()).toMatchObject({ view: HELD, error: 'nope' })
    api.runApprovedGroupPlanLegs.mockResolvedValueOnce(HELD)
    expect(await store.runApproved(STOPS)).toBe(true)
    expect(api.runApprovedGroupPlanLegs).toHaveBeenLastCalledWith('g1', 'web', STOPS)
    expect(store.getState().error).toBeNull()
  })

  it('does nothing before the plan is read', async () => {
    const store = new GroupPlanStore('g1', () => 'web')
    expect(await store.remove('a', STOPS)).toBe(false)
    expect(api.removeGroupPlanLeg).not.toHaveBeenCalled()
  })

  it('sends each action from the gate its own way, and a story action needs its story', async () => {
    api.readGroupPlan.mockResolvedValue(HELD)
    api.replanGroupPlanLeg.mockResolvedValue(HELD)
    api.removeGroupPlanLeg.mockResolvedValue(HELD)
    api.runApprovedGroupPlanLegs.mockResolvedValue(HELD)
    api.sendGroupPlanDecision.mockResolvedValue(HELD)
    const store = new GroupPlanStore('g1', () => 'web')
    await store.refresh()
    expect(await store.act('replan', undefined, STOPS)).toBe(false)
    expect(await store.act('replan', 'a', STOPS)).toBe(true)
    expect(await store.act('remove', 'a', STOPS)).toBe(true)
    expect(await store.act('reject', 'c', STOPS)).toBe(true)
    expect(await store.act('run-approved', undefined, STOPS)).toBe(true)
    expect(api.replanGroupPlanLeg).toHaveBeenCalledWith('g1', 'a')
    expect(api.removeGroupPlanLeg).toHaveBeenCalledWith('g1', 'a', 'web', STOPS)
    expect(api.sendGroupPlanDecision).toHaveBeenCalledWith('g1', {
      choice: 'reject',
      note: undefined,
      decidedVia: 'web',
      newProjects: [],
      stops: STOPS,
      legId: 'c',
    })
    expect(api.runApprovedGroupPlanLegs).toHaveBeenCalledWith('g1', 'web', STOPS)
  })
})
