import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ publishProcessRunNow: vi.fn() }))
vi.mock('../api/processDeliveryApi', () => api)

import { PROCESS_PUBLISH_NOW_COPY } from '../utils/processDeliveryConstants'
import { ProcessPublishNowStore } from './processPublishNowStore'

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

beforeEach(() => {
  api.publishProcessRunNow.mockReset()
})

describe('ProcessPublishNowStore', () => {
  it('starts with nothing pressed', () => {
    expect(new ProcessPublishNowStore('r1').getState()).toEqual({ phase: 'idle' })
  })

  it('shows the press at once, then that it was sent', async () => {
    const answer = deferred<unknown>()
    api.publishProcessRunNow.mockReturnValue(answer.promise)
    const store = new ProcessPublishNowStore('r1')
    const seen: string[] = []
    store.subscribe(() => seen.push(store.getState().phase))

    const going = store.publish(7)
    expect(store.getState()).toEqual({ phase: 'publishing' })
    answer.resolve({ repos: [] })

    expect(await going).toBe(true)
    expect(store.getState()).toEqual({ phase: 'sent' })
    expect(seen).toEqual(['publishing', 'sent'])
    expect(api.publishProcessRunNow).toHaveBeenCalledWith('r1', 7)
  })

  it('says why it was refused', async () => {
    api.publishProcessRunNow.mockRejectedValue(new Error('Started on top of factory/api-1.'))
    const store = new ProcessPublishNowStore('r1')
    expect(await store.publish()).toBe(false)
    expect(store.getState()).toEqual({
      phase: 'refused',
      error: 'Started on top of factory/api-1.',
    })
  })

  it('says it failed in its own words when the host gives none', async () => {
    api.publishProcessRunNow.mockRejectedValue({})
    const store = new ProcessPublishNowStore('r1')
    await store.publish()
    expect(store.getState().error).toBe(PROCESS_PUBLISH_NOW_COPY.failed)
  })

  it('takes a second press while it goes as the same press', async () => {
    const answer = deferred<unknown>()
    api.publishProcessRunNow.mockReturnValue(answer.promise)
    const store = new ProcessPublishNowStore('r1')
    const first = store.publish()
    const second = store.publish()
    answer.resolve({ repos: [] })
    expect(await Promise.all([first, second])).toEqual([true, true])
    expect(api.publishProcessRunNow).toHaveBeenCalledTimes(1)
  })

  it('can be pressed again once it answered, forgetting the last refusal', async () => {
    api.publishProcessRunNow.mockRejectedValueOnce(new Error('No.'))
    api.publishProcessRunNow.mockResolvedValueOnce({ repos: [] })
    const store = new ProcessPublishNowStore('r1')
    await store.publish()
    const again = store.publish()
    expect(store.getState()).toEqual({ phase: 'publishing' })
    expect(await again).toBe(true)
  })

  it('stops telling a listener that left', async () => {
    api.publishProcessRunNow.mockResolvedValue({ repos: [] })
    const store = new ProcessPublishNowStore('r1')
    const listener = vi.fn()
    store.subscribe(listener)()
    await store.publish()
    expect(listener).not.toHaveBeenCalled()
  })
})
