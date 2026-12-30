import type { BranchCleanUp } from 'thefactory-tools/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ readBranchCleanUp: vi.fn(), confirmBranchCleanUp: vi.fn() }))
vi.mock('../api/branchCleanUpApi', () => api)

import { BRANCH_CLEAN_UP_COPY } from '../utils/branchCleanUpConstants'
import { BranchCleanUpStore } from './branchCleanUpStore'

const LIST: BranchCleanUp = {
  enabled: true,
  confirmed: false,
  remove: [
    { branch: 'feature/a', tip: 'a1', local: true, remote: 'origin' },
    { branch: 'feature/b', tip: 'b1', local: false, remote: 'origin' },
  ],
  keep: [],
}

const DRAWN = LIST.remove.map(({ branch, tip }) => ({ branch, tip }))

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const refused = (error: string) => ({
  isAxiosError: true,
  response: { status: 503, data: { error } },
})

const opened = async () => {
  const store = new BranchCleanUpStore('shop')
  store.follow(true)
  await store.read('dev')
  return store
}

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset()
  api.readBranchCleanUp.mockResolvedValue(LIST)
  api.confirmBranchCleanUp.mockResolvedValue({ removed: ['feature/a', 'feature/b'], kept: [] })
})

describe('BranchCleanUpStore', () => {
  it('reads nothing while the setting is off', async () => {
    const store = new BranchCleanUpStore('shop')
    store.follow(false)
    await store.read('dev')
    expect(api.readBranchCleanUp).not.toHaveBeenCalled()
  })

  it('waits for the list in view only when the setting was switched on here', () => {
    const found = new BranchCleanUpStore('shop')
    found.follow(true)
    expect(found.getState()).toEqual({ active: true, waiting: false })
    const switched = new BranchCleanUpStore('shop')
    switched.follow(false)
    switched.follow(true)
    expect(switched.getState()).toEqual({ active: true, waiting: true })
  })

  it('reads once per base branch, and not again once confirmed', async () => {
    const store = await opened()
    await store.read('dev')
    expect(api.readBranchCleanUp).toHaveBeenCalledTimes(1)
    const again = store.read('main')
    expect(store.getState()).toEqual({ active: true, waiting: true })
    await again
    expect(api.readBranchCleanUp).toHaveBeenCalledTimes(2)
    await store.confirm(DRAWN)
    await store.read('dev')
    expect(api.readBranchCleanUp).toHaveBeenCalledTimes(2)
  })

  it('drops an answer that comes after the setting was switched off', async () => {
    const reading = deferred<BranchCleanUp>()
    api.readBranchCleanUp.mockReturnValueOnce(reading.promise)
    const store = new BranchCleanUpStore('shop')
    store.follow(true)
    const read = store.read('dev')
    store.follow(false)
    reading.resolve(LIST)
    await read
    expect(store.getState()).toEqual({ active: false, waiting: false })
  })

  it('says why the list could not be read, and reads it again', async () => {
    api.readBranchCleanUp.mockRejectedValueOnce(refused('Down.'))
    const store = await opened()
    expect(store.getState().readError).toBe('Down.')
    const again = store.retry()
    expect(store.getState()).toEqual({ active: true, waiting: true })
    await again
    expect(store.getState().list).toBe(LIST)
  })

  it('says it is done at once, sends each branch at its commit, then keeps what happened', async () => {
    const sending = deferred<unknown>()
    api.confirmBranchCleanUp.mockReturnValueOnce(sending.promise)
    const store = await opened()
    const done = store.confirm(DRAWN)
    expect(store.getState().confirmed).toEqual({ asked: 2 })
    void store.confirm(DRAWN)
    const result = { removed: ['feature/a'], kept: [{ branch: 'feature/b', reason: 'New' }] }
    sending.resolve(result)
    await done
    expect(api.confirmBranchCleanUp).toHaveBeenCalledTimes(1)
    expect(api.confirmBranchCleanUp).toHaveBeenCalledWith('shop', {
      branches: [
        { branch: 'feature/a', tip: 'a1' },
        { branch: 'feature/b', tip: 'b1' },
      ],
    })
    expect(store.getState().confirmed).toEqual({ asked: 2, result })
  })

  it('confirms an empty list too', async () => {
    api.readBranchCleanUp.mockResolvedValue({ ...LIST, remove: [] })
    const store = await opened()
    await store.confirm([])
    expect(api.confirmBranchCleanUp).toHaveBeenCalledWith('shop', { branches: [] })
  })

  it('sends nothing when the list changed after it was drawn, and shows a fresh one with why', async () => {
    const unseen = { branch: 'feature/unseen', tip: 'u1', local: true, remote: 'origin' }
    const changed = [
      { ...LIST, remove: [...LIST.remove, unseen] },
      { ...LIST, remove: LIST.remove.slice(1) },
      { ...LIST, remove: [{ ...LIST.remove[0]!, tip: 'a2' }, LIST.remove[1]!] },
    ]
    for (const list of changed) {
      api.readBranchCleanUp.mockReset()
      api.readBranchCleanUp.mockResolvedValueOnce(LIST).mockResolvedValue(list)
      const store = await opened()
      await store.read('main')
      await store.confirm(DRAWN)
      expect(api.confirmBranchCleanUp).not.toHaveBeenCalled()
      expect(api.readBranchCleanUp).toHaveBeenCalledTimes(3)
      expect(store.getState()).toMatchObject({ list, error: BRANCH_CLEAN_UP_COPY.changed })
      expect(store.getState().confirmed).toBeUndefined()
    }
  })

  it('sends nothing while the list is being read again', async () => {
    const store = await opened()
    const reading = deferred<BranchCleanUp>()
    api.readBranchCleanUp.mockReturnValueOnce(reading.promise)
    const again = store.read('main')
    await store.confirm(DRAWN)
    expect(api.confirmBranchCleanUp).not.toHaveBeenCalled()
    reading.resolve(LIST)
    await again
    expect(store.getState().list).toBe(LIST)
  })

  it('confirms nothing it could not judge', async () => {
    api.readBranchCleanUp.mockResolvedValue({ ...LIST, remove: [], problem: 'No remote.' })
    const store = await opened()
    await store.confirm(DRAWN)
    expect(api.confirmBranchCleanUp).not.toHaveBeenCalled()
  })

  it('keeps saying a confirmed clean-up is paused while it is read again, and stops once it is not', async () => {
    const paused = { ...LIST, confirmed: true, remove: [], problem: 'Paused.' }
    api.readBranchCleanUp.mockResolvedValueOnce(paused)
    const store = await opened()
    api.readBranchCleanUp.mockRejectedValueOnce(refused('Down.'))
    const failing = store.retry()
    expect(store.getState()).toMatchObject({ paused: 'Paused.' })
    await failing
    expect(store.getState()).toMatchObject({ paused: 'Paused.', readError: 'Down.' })
    const running = { ...paused, problem: undefined }
    api.readBranchCleanUp.mockResolvedValueOnce(running)
    await store.retry()
    expect(store.getState().list).toBe(running)
    expect(store.getState().paused).toBeUndefined()
  })

  it('reads a paused clean-up again for another base branch, and a running one not', async () => {
    const confirmed = { ...LIST, confirmed: true, remove: [] }
    api.readBranchCleanUp.mockResolvedValueOnce({ ...confirmed, problem: 'Paused.' })
    const store = await opened()
    api.readBranchCleanUp.mockResolvedValueOnce(confirmed)
    await store.read('main')
    await store.read('other')
    expect(api.readBranchCleanUp).toHaveBeenCalledTimes(2)
  })

  it('puts the list back with why when the confirmation is refused, and clears why on the next', async () => {
    api.confirmBranchCleanUp.mockRejectedValueOnce(refused('Off.'))
    const store = await opened()
    await store.confirm(DRAWN)
    expect(store.getState()).toMatchObject({ list: LIST, error: 'Off.' })
    expect(store.getState().confirmed).toBeUndefined()
    await store.confirm(DRAWN)
    expect(store.getState().error).toBeUndefined()
  })

  it('keeps the list while turning off, and drops it once off', async () => {
    const saving = deferred<void>()
    const store = await opened()
    const off = store.turnOff(() => saving.promise)
    store.follow(false)
    expect(store.getState().list).toBe(LIST)
    saving.resolve()
    await off
    expect(store.getState()).toEqual({ active: false, waiting: false })
  })

  it('stays as it was, with why, when turning off is refused', async () => {
    const store = await opened()
    await store.turnOff(() => Promise.reject(new Error('')))
    store.follow(true)
    expect(store.getState()).toMatchObject({
      active: true,
      list: LIST,
      error: BRANCH_CLEAN_UP_COPY.turnOffFailed,
    })
    await store.read('dev')
    expect(api.readBranchCleanUp).toHaveBeenCalledTimes(1)
  })
})
