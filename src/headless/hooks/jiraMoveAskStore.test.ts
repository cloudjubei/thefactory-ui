import { describe, expect, it, vi } from 'vitest'
import type { TicketMoveStatus } from '../utils/ticketStatusMoveTypes'
import { JiraMoveAskStore } from './jiraMoveAskStore'

const IN_PROGRESS: TicketMoveStatus = { status: 'In Progress', statusCategory: 'indeterminate' }

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('JiraMoveAskStore', () => {
  it('has asked for nothing until an ask is requested', () => {
    const read = vi.fn()
    const store = new JiraMoveAskStore(read)
    expect(store.getState('a1')).toEqual({ kind: 'idle' })
    expect(read).not.toHaveBeenCalled()
  })

  it('reads an ask once: loading, then where its move leads, and never asks again', async () => {
    const wait = deferred<TicketMoveStatus | undefined>()
    const read = vi.fn(() => wait.promise)
    const store = new JiraMoveAskStore(read)
    const heard = vi.fn()
    store.subscribe(heard)
    store.request('a1')
    expect(store.getState('a1')).toEqual({ kind: 'loading' })
    store.request('a1')
    wait.resolve(IN_PROGRESS)
    await vi.waitFor(() => expect(store.getState('a1')).toEqual({ kind: 'ready', to: IN_PROGRESS }))
    store.request('a1')
    expect(read).toHaveBeenCalledTimes(1)
    expect(heard).toHaveBeenCalledTimes(2)
  })

  it('keeps an answer that names no status as read, and does not ask again', async () => {
    const read = vi.fn(async () => undefined)
    const store = new JiraMoveAskStore(read)
    store.request('a1')
    await vi.waitFor(() => expect(store.getState('a1')).toEqual({ kind: 'ready' }))
    store.request('a1')
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('keeps each ask apart', async () => {
    const read = vi.fn(async (id: string) => (id === 'a1' ? IN_PROGRESS : { status: 'Done' }))
    const store = new JiraMoveAskStore(read)
    store.request('a1')
    store.request('a2')
    await vi.waitFor(() => expect(store.getState('a2').kind).toBe('ready'))
    expect(store.getState('a1')).toEqual({ kind: 'ready', to: IN_PROGRESS })
    expect(store.getState('a2')).toEqual({ kind: 'ready', to: { status: 'Done' } })
    expect(store.getState('a3')).toEqual({ kind: 'idle' })
  })

  it('says a read failed, and tries again when asked again', async () => {
    const read = vi
      .fn<(id: string) => Promise<TicketMoveStatus | undefined>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(IN_PROGRESS)
    const store = new JiraMoveAskStore(read)
    store.request('a1')
    await vi.waitFor(() => expect(store.getState('a1')).toEqual({ kind: 'failed' }))
    store.request('a1')
    await vi.waitFor(() => expect(store.getState('a1')).toEqual({ kind: 'ready', to: IN_PROGRESS }))
    expect(read).toHaveBeenCalledTimes(2)
  })

  it('stops telling a listener that unsubscribed', async () => {
    const store = new JiraMoveAskStore(async () => IN_PROGRESS)
    const heard = vi.fn()
    const stop = store.subscribe(heard)
    stop()
    store.request('a1')
    await vi.waitFor(() => expect(store.getState('a1').kind).toBe('ready'))
    expect(heard).not.toHaveBeenCalled()
  })
})
