import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  getMachineCheckLimits: vi.fn(),
  putMachineCheckLimits: vi.fn(),
}))
vi.mock('../api/generated', () => api)

import type { MachineCheckLimits } from '../utils/machineCheckLimitsTypes'
import { MachineCheckLimitsStore } from './machineCheckLimitsStore'

const HELD: MachineCheckLimits = {
  heavyAtOnce: { value: 2, default: 2, source: 'default' },
  testMemoryMb: { value: 6144, default: 6144, source: 'default' },
  loadPerCore: { value: 1.5, default: 1.5, source: 'env' },
  loadWaitMaxMs: { value: 600_000, default: 600_000, source: 'default' },
  timeLimitFactor: { value: 2, default: 1, source: 'saved' },
  learnedLimitCapFactor: { value: 3, default: 3, source: 'default' },
}

const refused = (status: number, error?: string) =>
  Object.assign(new Error('Request failed'), {
    isAxiosError: true,
    response: { status, data: error ? { error } : {} },
  })

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const answer = (data: MachineCheckLimits) => ({ data })

const read = async (): Promise<MachineCheckLimitsStore> => {
  const store = new MachineCheckLimitsStore()
  await store.refresh()
  return store
}

beforeEach(() => {
  api.getMachineCheckLimits.mockReset().mockResolvedValue(answer(HELD))
  api.putMachineCheckLimits.mockReset()
})

describe('MachineCheckLimitsStore reading', () => {
  it('starts loading with nothing read', () => {
    expect(new MachineCheckLimitsStore().getState()).toEqual({
      limits: null,
      loading: true,
      readError: null,
      saveError: null,
      drafts: {},
      saving: {},
    })
  })

  it('reads the limits once for reads asked together, telling listeners', async () => {
    const store = new MachineCheckLimitsStore()
    const heard = vi.fn()
    const stop = store.subscribe(heard)
    await Promise.all([store.refresh(), store.refresh()])
    expect(api.getMachineCheckLimits).toHaveBeenCalledTimes(1)
    expect(api.getMachineCheckLimits).toHaveBeenCalledWith({ throwOnError: true })
    expect(store.getState()).toMatchObject({ limits: HELD, loading: false, readError: null })
    expect(heard).toHaveBeenCalled()
    stop()
    heard.mockClear()
    store.setDraft('heavyAtOnce', '3')
    expect(heard).not.toHaveBeenCalled()
  })

  it('says why a read failed, keeping what it read before', async () => {
    const store = await read()
    api.getMachineCheckLimits.mockRejectedValueOnce(refused(500, 'Settings are unreadable.'))
    await store.refresh()
    expect(store.getState()).toMatchObject({
      limits: HELD,
      loading: false,
      readError: 'Settings are unreadable.',
    })
  })

  it('falls back to its own words when a failed read says nothing', async () => {
    const store = new MachineCheckLimitsStore()
    api.getMachineCheckLimits.mockRejectedValueOnce({})
    await store.refresh()
    expect(store.getState()).toMatchObject({
      limits: null,
      loading: false,
      readError: 'Could not read the check limits.',
    })
  })

  it('keeps a limit that is still saving when a read answers first', async () => {
    const store = await read()
    const put = deferred<{ data: MachineCheckLimits }>()
    api.putMachineCheckLimits.mockReturnValueOnce(put.promise)
    store.setDraft('heavyAtOnce', '5')
    const saving = store.save('heavyAtOnce')
    api.getMachineCheckLimits.mockResolvedValueOnce(
      answer({ ...HELD, testMemoryMb: { value: 4096, default: 6144, source: 'env' } }),
    )
    await store.refresh()
    expect(store.getState().limits?.heavyAtOnce).toEqual({ value: 5, default: 2, source: 'saved' })
    expect(store.getState().limits?.testMemoryMb.value).toBe(4096)
    put.resolve(answer({ ...HELD, heavyAtOnce: { value: 5, default: 2, source: 'saved' } }))
    await saving
  })
})

describe('MachineCheckLimitsStore saving', () => {
  it('does nothing before the limits are read or with nothing typed', async () => {
    const store = new MachineCheckLimitsStore()
    store.setDraft('heavyAtOnce', '3')
    expect(await store.save('heavyAtOnce')).toBe(false)
    const readStore = await read()
    expect(await readStore.save('heavyAtOnce')).toBe(false)
    expect(api.putMachineCheckLimits).not.toHaveBeenCalled()
  })

  it('sends nothing for a value that cannot be saved, keeping what was typed', async () => {
    const store = await read()
    store.setDraft('heavyAtOnce', '0')
    expect(await store.save('heavyAtOnce')).toBe(false)
    expect(store.getState().drafts).toEqual({ heavyAtOnce: '0' })
    expect(api.putMachineCheckLimits).not.toHaveBeenCalled()
  })

  it('drops a typed value that is already in effect without sending it', async () => {
    const store = await read()
    store.setDraft('loadWaitMaxMs', '10')
    expect(await store.save('loadWaitMaxMs')).toBe(true)
    expect(store.getState().drafts).toEqual({})
    expect(api.putMachineCheckLimits).not.toHaveBeenCalled()
  })

  it('shows a save at once, then what the server holds', async () => {
    const store = await read()
    const put = deferred<{ data: MachineCheckLimits }>()
    api.putMachineCheckLimits.mockReturnValueOnce(put.promise)
    store.setDraft('loadWaitMaxMs', '2.5')
    store.setDraft('heavyAtOnce', '4')
    const saving = store.save('loadWaitMaxMs')
    expect(api.putMachineCheckLimits).toHaveBeenCalledWith({
      body: { loadWaitMaxMs: 150_000 },
      throwOnError: true,
    })
    expect(store.getState()).toMatchObject({
      limits: { loadWaitMaxMs: { value: 150_000, default: 600_000, source: 'saved' } },
      drafts: { heavyAtOnce: '4' },
      saving: { loadWaitMaxMs: true },
      saveError: null,
    })
    const held = { ...HELD, loadWaitMaxMs: { value: 150_000, default: 600_000, source: 'saved' } }
    put.resolve(answer(held as MachineCheckLimits))
    expect(await saving).toBe(true)
    expect(store.getState()).toMatchObject({ limits: held, saving: {} })
  })

  it('goes back to what the server held and says which limit and why when refused', async () => {
    const store = await read()
    api.putMachineCheckLimits.mockRejectedValueOnce(
      refused(400, 'testMemoryMb must be a whole number of at least 1.'),
    )
    store.setDraft('testMemoryMb', '9000')
    expect(await store.save('testMemoryMb')).toBe(false)
    expect(store.getState()).toMatchObject({
      limits: HELD,
      drafts: {},
      saving: {},
      saveError: 'Test memory: not saved. testMemoryMb must be a whole number of at least 1.',
    })
  })

  it('says the server could not be reached when a save gets no answer', async () => {
    const store = await read()
    api.putMachineCheckLimits.mockRejectedValueOnce({ isAxiosError: true })
    store.setDraft('loadPerCore', '2')
    await store.save('loadPerCore')
    expect(store.getState().saveError).toBe(
      'Busy machine: not saved. Could not reach the backend. Check that it is running and reachable.',
    )
    expect(store.getState().limits?.loadPerCore).toEqual(HELD.loadPerCore)
  })

  it('clears an earlier refusal when the next save starts', async () => {
    const store = await read()
    api.putMachineCheckLimits.mockRejectedValueOnce(new Error('down'))
    store.setDraft('heavyAtOnce', '3')
    await store.save('heavyAtOnce')
    expect(store.getState().saveError).toBe('Heavy checks at once: not saved. down')
    api.putMachineCheckLimits.mockReturnValueOnce(new Promise(() => undefined))
    store.setDraft('heavyAtOnce', '3')
    void store.save('heavyAtOnce')
    expect(store.getState().saveError).toBeNull()
  })

  it('lets a newer save of a limit win over an older answer, either way it goes', async () => {
    const store = await read()
    const first = deferred<{ data: MachineCheckLimits }>()
    const second = deferred<{ data: MachineCheckLimits }>()
    api.putMachineCheckLimits.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    store.setDraft('heavyAtOnce', '3')
    const older = store.save('heavyAtOnce')
    store.setDraft('heavyAtOnce', '4')
    const newer = store.save('heavyAtOnce')
    first.resolve(answer({ ...HELD, heavyAtOnce: { value: 3, default: 2, source: 'saved' } }))
    expect(await older).toBe(true)
    expect(store.getState().limits?.heavyAtOnce.value).toBe(4)
    expect(store.getState().saving).toEqual({ heavyAtOnce: true })
    second.reject(new Error('down'))
    expect(await newer).toBe(false)
    expect(store.getState().limits?.heavyAtOnce).toEqual({ value: 3, default: 2, source: 'saved' })
  })

  it('ignores an older refusal once a newer save of the limit is on its way', async () => {
    const store = await read()
    const first = deferred<{ data: MachineCheckLimits }>()
    api.putMachineCheckLimits
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce(
        answer({ ...HELD, heavyAtOnce: { value: 4, default: 2, source: 'saved' } }),
      )
    store.setDraft('heavyAtOnce', '3')
    const older = store.save('heavyAtOnce')
    store.setDraft('heavyAtOnce', '4')
    expect(await store.save('heavyAtOnce')).toBe(true)
    first.reject(new Error('down'))
    expect(await older).toBe(false)
    expect(store.getState()).toMatchObject({
      limits: { heavyAtOnce: { value: 4, source: 'saved' } },
      saveError: null,
    })
  })

  it('keeps another limit that is still saving when one save answers', async () => {
    const store = await read()
    const memory = deferred<{ data: MachineCheckLimits }>()
    api.putMachineCheckLimits
      .mockReturnValueOnce(memory.promise)
      .mockResolvedValueOnce(
        answer({ ...HELD, heavyAtOnce: { value: 3, default: 2, source: 'saved' } }),
      )
    store.setDraft('testMemoryMb', '8192')
    const memorySaving = store.save('testMemoryMb')
    store.setDraft('heavyAtOnce', '3')
    await store.save('heavyAtOnce')
    expect(store.getState().limits).toMatchObject({
      heavyAtOnce: { value: 3, source: 'saved' },
      testMemoryMb: { value: 8192, source: 'saved' },
    })
    expect(store.getState().saving).toEqual({ testMemoryMb: true })
    memory.resolve(
      answer({
        ...HELD,
        heavyAtOnce: { value: 3, default: 2, source: 'saved' },
        testMemoryMb: { value: 8192, default: 6144, source: 'saved' },
      }),
    )
    await memorySaving
    expect(store.getState().saving).toEqual({})
  })
})

describe('MachineCheckLimitsStore resetting', () => {
  it('does nothing before the limits are read, or for a value that is not saved', async () => {
    expect(await new MachineCheckLimitsStore().reset('timeLimitFactor')).toBe(false)
    const store = await read()
    expect(await store.reset('loadPerCore')).toBe(false)
    expect(api.putMachineCheckLimits).not.toHaveBeenCalled()
  })

  it('shows the default at once, then whatever the server falls back to', async () => {
    const store = await read()
    const put = deferred<{ data: MachineCheckLimits }>()
    api.putMachineCheckLimits.mockReturnValueOnce(put.promise)
    store.setDraft('timeLimitFactor', '5')
    const resetting = store.reset('timeLimitFactor')
    expect(api.putMachineCheckLimits).toHaveBeenCalledWith({
      body: { timeLimitFactor: null },
      throwOnError: true,
    })
    expect(store.getState()).toMatchObject({
      limits: { timeLimitFactor: { value: 1, default: 1, source: 'default' } },
      drafts: {},
    })
    put.resolve(answer({ ...HELD, timeLimitFactor: { value: 1.5, default: 1, source: 'env' } }))
    expect(await resetting).toBe(true)
    expect(store.getState().limits?.timeLimitFactor).toEqual({
      value: 1.5,
      default: 1,
      source: 'env',
    })
  })

  it('brings the saved value back when the reset is refused', async () => {
    const store = await read()
    api.putMachineCheckLimits.mockRejectedValueOnce(refused(503))
    expect(await store.reset('timeLimitFactor')).toBe(false)
    expect(store.getState()).toMatchObject({
      limits: { timeLimitFactor: HELD.timeLimitFactor },
      saveError:
        'Time limits: not saved. The backend is temporarily unavailable. Try again in a moment.',
    })
  })
})
