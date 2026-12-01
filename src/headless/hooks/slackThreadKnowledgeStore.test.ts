import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SlackThreadSaved } from '../utils/slackThreadKnowledgeTypes'

const api = vi.hoisted(() => ({ saveSlackThreadToKnowledge: vi.fn() }))

vi.mock('../api/slackThreadKnowledgeApi', () => api)

import { SlackThreadKnowledgeStore } from './slackThreadKnowledgeStore'

const MESSAGE = 'https://acme.slack.com/archives/C07REVIEWS/p1763380000123456'

const SAVED: SlackThreadSaved = {
  document: {
    id: 'slack-thread-1',
    projectId: 'web',
    title: 'Login fails',
    permalink: MESSAGE,
    messageCount: 3,
    created: true,
  },
}

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const backendError = (status: number, error?: string) => ({
  isAxiosError: true,
  response: { status, data: error ? { error } : {} },
})

const SAVE = { permalink: MESSAGE, projectId: 'web', action: 'knowledge' as const }

beforeEach(() => {
  api.saveSlackThreadToKnowledge.mockReset()
})

describe('SlackThreadKnowledgeStore', () => {
  it('starts with nothing saved', () => {
    expect(new SlackThreadKnowledgeStore('osc').getState()).toEqual({})
  })

  it('shows the save on its way at once, then what it became', async () => {
    const answer = deferred<SlackThreadSaved>()
    api.saveSlackThreadToKnowledge.mockReturnValue(answer.promise)
    const store = new SlackThreadKnowledgeStore('osc')
    const heard = vi.fn()
    store.subscribe(heard)
    const done = store.save({ ...SAVE, connectionId: 'slack-1' })
    expect(store.getState()).toEqual({ saving: 'knowledge' })
    expect(heard).toHaveBeenCalled()
    answer.resolve(SAVED)
    expect(await done).toBe(true)
    expect(api.saveSlackThreadToKnowledge).toHaveBeenCalledWith('osc', {
      permalink: MESSAGE,
      projectId: 'web',
      connectionId: 'slack-1',
    })
    expect(store.getState()).toEqual({ saved: SAVED })
  })

  it('asks for a story too when that was pressed', async () => {
    api.saveSlackThreadToKnowledge.mockResolvedValue(SAVED)
    await new SlackThreadKnowledgeStore('osc').save({ ...SAVE, action: 'story' })
    expect(api.saveSlackThreadToKnowledge).toHaveBeenCalledWith('osc', {
      permalink: MESSAGE,
      projectId: 'web',
      story: {},
    })
  })

  it('sends a press repeated while a save is on its way once', async () => {
    api.saveSlackThreadToKnowledge.mockReturnValue(new Promise(() => {}))
    const store = new SlackThreadKnowledgeStore('osc')
    void store.save(SAVE)
    expect(await store.save({ ...SAVE, action: 'story' })).toBe(false)
    expect(api.saveSlackThreadToKnowledge).toHaveBeenCalledTimes(1)
    expect(store.getState().saving).toBe('knowledge')
  })

  it('keeps the last save and says why, with the status, when one is refused', async () => {
    api.saveSlackThreadToKnowledge.mockResolvedValueOnce(SAVED)
    const store = new SlackThreadKnowledgeStore('osc')
    await store.save(SAVE)
    api.saveSlackThreadToKnowledge.mockRejectedValueOnce(
      backendError(409, 'This Slack connection needs you to sign in again.'),
    )
    expect(await store.save(SAVE)).toBe(false)
    expect(store.getState()).toEqual({
      saved: SAVED,
      failure: { status: 409, message: 'This Slack connection needs you to sign in again.' },
    })
  })

  it('clears the failure once a save goes through', async () => {
    api.saveSlackThreadToKnowledge.mockRejectedValueOnce(backendError(502, 'Slack is down'))
    const store = new SlackThreadKnowledgeStore('osc')
    await store.save(SAVE)
    api.saveSlackThreadToKnowledge.mockResolvedValueOnce(SAVED)
    await store.save(SAVE)
    expect(store.getState()).toEqual({ saved: SAVED })
  })

  it('falls back to its own words, with no status, for a failure it cannot read', async () => {
    api.saveSlackThreadToKnowledge.mockRejectedValue({})
    const store = new SlackThreadKnowledgeStore('osc')
    await store.save(SAVE)
    expect(store.getState().failure).toEqual({ message: 'The thread was not saved.' })
  })

  it('stops telling a listener once it leaves', async () => {
    api.saveSlackThreadToKnowledge.mockResolvedValue(SAVED)
    const store = new SlackThreadKnowledgeStore('osc')
    const heard = vi.fn()
    const leave = store.subscribe(heard)
    leave()
    await store.save(SAVE)
    expect(heard).not.toHaveBeenCalled()
  })
})
