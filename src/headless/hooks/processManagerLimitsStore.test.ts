import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  raiseRunManagerLimits: vi.fn(),
  raiseGroupRunManagerLimits: vi.fn(),
}))
vi.mock('../api/processManagerLimitsApi', () => api)

import { PROCESS_MANAGER_LIMITS_COPY } from '../utils/processManagerRaiseConstants'
import { ProcessManagerLimitsStore } from './processManagerLimitsStore'
import type { ProcessManagerLimitsTarget } from '../utils/processManagerRaiseTypes'

const RUN: ProcessManagerLimitsTarget = { kind: 'run', runId: 'run-1' }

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
  api.raiseRunManagerLimits.mockReset()
  api.raiseGroupRunManagerLimits.mockReset()
})

describe('ProcessManagerLimitsStore', () => {
  it('shows the raised limits at once, before the host answers', async () => {
    const answer = deferred<unknown>()
    api.raiseRunManagerLimits.mockReturnValue(answer.promise)
    const store = new ProcessManagerLimitsStore(RUN, () => 'desktop')
    const applied = store.apply({ questions: 10 }, true)
    expect(store.getState()).toEqual({ raised: { questions: 10 }, applying: true, error: null })
    expect(api.raiseRunManagerLimits).toHaveBeenCalledWith('run-1', {
      limits: { questions: 10 },
      alsoForNewRuns: true,
      decidedVia: 'desktop',
    })
    answer.resolve({ runId: 'run-1', retaken: true })
    await expect(applied).resolves.toBe(true)
    expect(store.getState()).toEqual({ raised: { questions: 10 }, applying: false, error: null })
  })

  it('leaves out saving for new runs unless ticked', async () => {
    api.raiseRunManagerLimits.mockResolvedValue({})
    const store = new ProcessManagerLimitsStore(RUN, () => 'web')
    await store.apply({ turns: 25 }, false)
    expect(api.raiseRunManagerLimits).toHaveBeenCalledWith('run-1', {
      limits: { turns: 25 },
      decidedVia: 'web',
    })
  })

  it('puts the limits back and says why when the host refuses', async () => {
    api.raiseRunManagerLimits.mockResolvedValueOnce({})
    const store = new ProcessManagerLimitsStore(RUN, () => 'web')
    await store.apply({ turns: 25 }, false)
    api.raiseRunManagerLimits.mockRejectedValueOnce(new Error('Its manager is off.'))
    await expect(store.apply({ questions: 10 }, false)).resolves.toBe(false)
    expect(store.getState()).toEqual({
      raised: { turns: 25 },
      applying: false,
      error: 'Its manager is off.',
    })
  })

  it('falls back to its own words when the refusal says nothing', async () => {
    api.raiseRunManagerLimits.mockRejectedValueOnce({})
    const store = new ProcessManagerLimitsStore(RUN, () => 'web')
    await store.apply({ questions: 10 }, false)
    expect(store.getState().error).toBe(PROCESS_MANAGER_LIMITS_COPY.failed)
  })

  it('sends nothing when no limit changed, and one raise at a time', async () => {
    const answer = deferred<unknown>()
    api.raiseRunManagerLimits.mockReturnValue(answer.promise)
    const store = new ProcessManagerLimitsStore(RUN, () => 'web')
    await expect(store.apply({}, true)).resolves.toBe(false)
    expect(api.raiseRunManagerLimits).not.toHaveBeenCalled()
    const first = store.apply({ questions: 10 }, false)
    await expect(store.apply({ questions: 12 }, false)).resolves.toBe(false)
    expect(api.raiseRunManagerLimits).toHaveBeenCalledTimes(1)
    answer.resolve({})
    await first
  })

  it('tells its listeners of each change and clears a refusal on asking', async () => {
    api.raiseRunManagerLimits.mockRejectedValueOnce(new Error('No.'))
    const store = new ProcessManagerLimitsStore(RUN, () => 'web')
    const listener = vi.fn()
    store.subscribe(listener)
    await store.apply({ questions: 10 }, false)
    expect(listener).toHaveBeenCalledTimes(2)
    store.clearError()
    expect(store.getState().error).toBeNull()
  })

  it('raises a group run’s own manager limits through the group run’s route', async () => {
    api.raiseGroupRunManagerLimits.mockResolvedValue({ groupRunId: 'group-1', legs: [] })
    const store = new ProcessManagerLimitsStore(
      { kind: 'group-run', groupRunId: 'group-1' },
      () => 'mobile',
    )
    await expect(store.apply({ turns: 30 }, true)).resolves.toBe(true)
    expect(api.raiseGroupRunManagerLimits).toHaveBeenCalledWith('group-1', {
      limits: { turns: 30 },
      alsoForNewRuns: true,
      decidedVia: 'mobile',
    })
    expect(api.raiseRunManagerLimits).not.toHaveBeenCalled()
    expect(store.getState()).toEqual({ raised: { turns: 30 }, applying: false, error: null })
  })
})
