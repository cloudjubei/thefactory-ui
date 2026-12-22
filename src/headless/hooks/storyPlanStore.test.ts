import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { StoryPlanReading } from 'thefactory-tools/types'

const api = vi.hoisted(() => ({
  readStoryPlan: vi.fn(),
  saveStoryPlanAnswer: vi.fn(),
  saveStoryPlanBuiltKeep: vi.fn(),
}))
vi.mock('../api/storyPlanApi', () => api)

import { STORY_PLAN_GATE_COPY } from '../utils/storyPlanGateConstants'
import { StoryPlanStore } from './storyPlanStore'

const READING = {
  draft: { storyId: 's1', runId: 'r1', story: {}, features: [], questions: [], changeRequests: [] },
  view: {
    storyId: 's1',
    runId: 'r1',
    spec: [],
    features: [],
    questions: [{ id: 'q1', question: 'Keep?', answers: ['Yes', 'No'] }],
    changeRequests: [],
    notReady: [],
  },
  planned: { id: 's1' },
} as unknown as StoryPlanReading

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const answerOf = (store: StoryPlanStore) => store.getState().reading?.view.questions[0]?.answer

beforeEach(() => {
  api.readStoryPlan.mockReset()
  api.saveStoryPlanAnswer.mockReset()
  api.saveStoryPlanBuiltKeep.mockReset()
  api.readStoryPlan.mockResolvedValue(READING)
})

describe('StoryPlanStore', () => {
  it('reads the plan once for reads asked together', async () => {
    const store = new StoryPlanStore('p1', 's1')
    await Promise.all([store.refresh(), store.refresh()])
    expect(api.readStoryPlan).toHaveBeenCalledTimes(1)
    expect(api.readStoryPlan).toHaveBeenCalledWith('p1', 's1')
    expect(store.getState()).toMatchObject({ reading: READING, loaded: true, error: null })
  })

  it('says why a read failed, keeping the plan it had', async () => {
    const store = new StoryPlanStore('p1', 's1')
    await store.refresh()
    api.readStoryPlan.mockRejectedValueOnce(new Error('down'))
    await store.refresh()
    expect(store.getState()).toMatchObject({ reading: READING, error: 'down' })
  })

  it('shows an answer at once, then the plan the host answers with', async () => {
    const store = new StoryPlanStore('p1', 's1')
    await store.refresh()
    const saved = deferred<StoryPlanReading>()
    api.saveStoryPlanAnswer.mockReturnValue(saved.promise)
    const answering = store.answer('q1', 'No')
    expect(answerOf(store)).toBe('No')
    expect(store.getState().answering).toEqual({ q1: 'No' })
    saved.resolve(READING)
    expect(await answering).toBe(true)
    expect(store.getState().answering).toEqual({})
    expect(api.saveStoryPlanAnswer).toHaveBeenCalledWith('p1', 's1', 'q1', 'No')
  })

  it('takes the same answer pressed again while it saves as the same press', async () => {
    const store = new StoryPlanStore('p1', 's1')
    await store.refresh()
    const saved = deferred<StoryPlanReading>()
    api.saveStoryPlanAnswer.mockReturnValue(saved.promise)
    const first = store.answer('q1', 'No')
    const again = store.answer('q1', 'No')
    saved.resolve(READING)
    await Promise.all([first, again])
    expect(api.saveStoryPlanAnswer).toHaveBeenCalledTimes(1)
  })

  it('puts the question back as it was when the host refuses the answer', async () => {
    const store = new StoryPlanStore('p1', 's1')
    await store.refresh()
    api.saveStoryPlanAnswer.mockRejectedValue(new Error('gone'))
    expect(await store.answer('q1', 'No')).toBe(false)
    expect(answerOf(store)).toBeUndefined()
    expect(store.getState().error).toBe(STORY_PLAN_GATE_COPY.answerFailed)
    expect(store.getState().answering).toEqual({})
  })

  it('answers nothing before the plan is read', async () => {
    const store = new StoryPlanStore('p1', 's1')
    expect(await store.answer('q1', 'No')).toBe(false)
    expect(api.saveStoryPlanAnswer).not.toHaveBeenCalled()
  })

  it('tells its listeners of every change, until they leave', async () => {
    const store = new StoryPlanStore('p1', 's1')
    const heard = vi.fn()
    const leave = store.subscribe(heard)
    await store.refresh()
    expect(heard).toHaveBeenCalled()
    leave()
    heard.mockClear()
    await store.refresh()
    expect(heard).not.toHaveBeenCalled()
  })
})

describe('StoryPlanStore — keeping a feature found already built', () => {
  const BUILT = {
    ...READING,
    view: { ...READING.view, built: [{ featureId: 'f1', evidence: 'On dev.', at: 'T' }] },
  } as StoryPlanReading
  const keptOf = (store: StoryPlanStore) => store.getState().reading?.view.built?.[0]?.keep

  it('shows the keep at once, then the plan the host answers with', async () => {
    api.readStoryPlan.mockResolvedValue(BUILT)
    const store = new StoryPlanStore('p1', 's1')
    await store.refresh()
    const saved = deferred<StoryPlanReading>()
    api.saveStoryPlanBuiltKeep.mockReturnValueOnce(saved.promise)
    const keeping = store.keepBuilt('f1', true)
    expect(keptOf(store)).toBe(true)
    expect(api.saveStoryPlanBuiltKeep).toHaveBeenCalledWith('p1', 's1', 'f1', true)
    saved.resolve(BUILT)
    expect(await keeping).toBe(true)
    expect(keptOf(store)).toBeUndefined()
  })

  it('puts the pick back and says so when the host refuses it', async () => {
    api.readStoryPlan.mockResolvedValue(BUILT)
    const store = new StoryPlanStore('p1', 's1')
    await store.refresh()
    api.saveStoryPlanBuiltKeep.mockRejectedValueOnce(new Error('down'))
    expect(await store.keepBuilt('f1', true)).toBe(false)
    expect(keptOf(store)).toBeUndefined()
    expect(store.getState().error).toBe(STORY_PLAN_GATE_COPY.keepFailed)
  })

  it('keeps nothing before the plan is read', async () => {
    const store = new StoryPlanStore('p1', 's1')
    expect(await store.keepBuilt('f1', true)).toBe(false)
    expect(api.saveStoryPlanBuiltKeep).not.toHaveBeenCalled()
  })
})
