import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  deleteCliAuthCache,
  listCliAgentSubscriptionWindows,
  listCliAuthCaches,
  listCliCapabilityScorecards,
  listCliImageVersions,
  updateCliAuthCache,
} from '../api/generated'
import type { CliAgentSubscriptionWindowEntry } from '../api/generated'
import { onUsageChange } from '../hooks/usageChangesStore'
import { CliConfigsProvider, useCliConfigs } from './CliConfigsContext'

const auth = vi.hoisted(() => ({ token: 'test' as string | null }))
const socket = vi.hoisted(() => {
  const handlers = new Map<string, Set<() => void>>()
  return {
    handlers,
    emit: (event: string) => handlers.get(event)?.forEach((h) => h()),
  }
})

vi.mock('../api', () => {
  const ws = {
    on: (event: string, handler: () => void) => {
      const set = socket.handlers.get(event) ?? new Set()
      socket.handlers.set(event, set)
      set.add(handler)
      return () => {
        set.delete(handler)
      }
    },
  }
  return {
    useApi: () => ({ ws, wsState: 'open' }),
    useAuth: () => ({ token: auth.token }),
  }
})

vi.mock('../api/generated', () => ({
  listCliAuthCaches: vi.fn(),
  deleteCliAuthCache: vi.fn(async () => ({})),
  updateCliAuthCache: vi.fn(),
  getActiveCliState: vi.fn(async () => ({ data: { activeCli: 'codex' } })),
  listCliAgentSubscriptionWindows: vi.fn(),
  listCliCapabilityScorecards: vi.fn(async () => ({ data: [] })),
  listCliImageVersions: vi.fn(async () => ({ data: { images: [], docker: 'missing' } })),
}))

const windows = vi.mocked(listCliAgentSubscriptionWindows)
const imageVersions = vi.mocked(listCliImageVersions)
const scorecards = vi.mocked(listCliCapabilityScorecards)
const caches = vi.mocked(listCliAuthCaches)
const update = vi.mocked(updateCliAuthCache)
const credential = {
  id: 'codex-login',
  cli: 'codex',
  name: 'Codex login',
  fileNames: [],
  createdAt: '2026-11-18T00:00:00Z',
  updatedAt: '2026-11-18T00:00:00Z',
}
const snapshot: CliAgentSubscriptionWindowEntry = {
  cli: 'codex',
  credentialId: credential.id,
  runId: 'latest-run',
  subscription: { windows: [{ usedPercent: 62, windowMinutes: 300, resetsAt: 1795050000 }] },
}

function response<T>(data: T): AxiosResponse<T> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { headers: new AxiosHeaders() },
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

afterEach(cleanup)

describe('CLI credential refresh and advisory plan windows', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    caches.mockResolvedValue(response([credential]))
    windows.mockResolvedValue(response([]))
  })

  it('loads credentials and active CLI before the advisory response arrives', async () => {
    const advisory = deferred<AxiosResponse<CliAgentSubscriptionWindowEntry[]>>()
    windows.mockReturnValueOnce(advisory.promise)

    const { result } = renderHook(useCliConfigs, { wrapper: CliConfigsProvider })
    await waitFor(() => expect(result.current.isLoaded).toBe(true))
    expect(result.current.caches).toEqual([credential])
    expect(result.current.activeCli).toBe('codex')
    expect(result.current.subscriptionWindows).toEqual([])

    await act(async () => advisory.resolve(response([snapshot])))
    expect(result.current.subscriptionWindows).toEqual([snapshot])
  })

  it('completes a credential deletion while the advisory refresh is still pending', async () => {
    const { result } = renderHook(useCliConfigs, { wrapper: CliConfigsProvider })
    await waitFor(() => expect(result.current.isLoaded).toBe(true))
    const advisory = deferred<AxiosResponse<CliAgentSubscriptionWindowEntry[]>>()
    windows.mockReturnValueOnce(advisory.promise)
    caches.mockResolvedValueOnce(response([]))

    const completed = vi.fn()
    await act(async () => {
      void result.current.deleteCache(credential.id).then(completed)
    })
    expect(deleteCliAuthCache).toHaveBeenCalledWith({
      path: { id: credential.id },
      throwOnError: true,
    })
    expect(completed).toHaveBeenCalledOnce()
    expect(result.current.caches).toEqual([])

    await act(async () => advisory.reject(new Error('Window endpoint unavailable')))
    expect(result.current.subscriptionWindowsError).toBe('Could not load plan windows.')
    expect(result.current.loadError).toBeNull()
  })

  it('does not let an older advisory response overwrite a newer refresh', async () => {
    const older = deferred<AxiosResponse<CliAgentSubscriptionWindowEntry[]>>()
    windows.mockReturnValueOnce(older.promise).mockResolvedValueOnce(response([snapshot]))
    const { result } = renderHook(useCliConfigs, { wrapper: CliConfigsProvider })

    await act(async () => result.current.refresh())
    expect(result.current.subscriptionWindows).toEqual([snapshot])

    await act(async () => older.resolve(response([{ ...snapshot, runId: 'older-run' }])))
    expect(result.current.subscriptionWindows).toEqual([snapshot])
  })
})

describe('reads that need a signed-in backend', () => {
  const image = { cli: 'codex', installed: '1.2.0', latest: '1.2.0', state: 'current' }
  const scorecard = { cli: 'codex', modelId: 'gpt-5', checks: [] }

  beforeEach(() => {
    vi.resetAllMocks()
    caches.mockResolvedValue(response([credential]))
    windows.mockResolvedValue(response([]))
    imageVersions.mockResolvedValue(response({ images: [image], docker: 'missing' }) as never)
    scorecards.mockResolvedValue(response([scorecard]) as never)
  })

  afterEach(() => {
    auth.token = 'test'
  })

  it('asks for nothing while signed out, so a page with no backend still draws', async () => {
    auth.token = null
    const { result } = renderHook(useCliConfigs, { wrapper: CliConfigsProvider })
    await act(async () => {})

    expect(imageVersions).not.toHaveBeenCalled()
    expect(scorecards).not.toHaveBeenCalled()
    expect(caches).not.toHaveBeenCalled()
    expect(result.current.cliImageVersions).toEqual([])
    expect(result.current.capabilityScorecards).toEqual([])
  })

  it('reads the CLI images and scorecards once a sign-in arrives', async () => {
    auth.token = null
    const { result, rerender } = renderHook(useCliConfigs, { wrapper: CliConfigsProvider })
    await act(async () => {})
    expect(imageVersions).not.toHaveBeenCalled()

    auth.token = 'signed-in'
    rerender()

    await waitFor(() => expect(result.current.cliImageVersions).toEqual([image]))
    expect(result.current.cliImagesLoading).toBe(false)
    expect(result.current.capabilityScorecards).toEqual([scorecard])
    expect(imageVersions).toHaveBeenCalledOnce()
    expect(scorecards).toHaveBeenCalledOnce()
  })

  it('reads them at once when already signed in', async () => {
    const { result } = renderHook(useCliConfigs, { wrapper: CliConfigsProvider })

    await waitFor(() => expect(result.current.cliImageVersions).toEqual([image]))
    expect(result.current.capabilityScorecards).toEqual([scorecard])
  })
})

describe("setting a sign-in's plan", () => {
  type Plan = { presetId: string; billing: 'subscription'; feeMonthlyUSD: number; paidBy: 'me' }
  const plan = (presetId: string, feeMonthlyUSD: number): Plan => ({
    presetId,
    billing: 'subscription',
    feeMonthlyUSD,
    paidBy: 'me',
  })
  const ultra = plan('ultra', 200)
  const max = plan('max', 100)
  const pro = plan('pro', 20)
  /** What the backend holds: the list answers it; a test sets it as the backend applies a save. */
  const server: { plan: Plan | undefined } = { plan: undefined }
  const held = () => (server.plan ? { ...credential, plan: server.plan } : credential)
  type Saved = AxiosResponse<typeof credential>

  beforeEach(() => {
    vi.resetAllMocks()
    server.plan = undefined
    caches.mockImplementation(async () => response([held()]) as never)
    windows.mockResolvedValue(response([]))
  })

  async function signedIn(start: Plan | null = pro) {
    server.plan = start ?? undefined
    const hook = renderHook(useCliConfigs, { wrapper: CliConfigsProvider })
    await waitFor(() => expect(hook.result.current.isLoaded).toBe(true))
    return hook
  }

  /** Two saves on their way: `max` asked first, `ultra` second. */
  async function twoSaves() {
    const first = deferred<Saved>()
    const second = deferred<Saved>()
    update.mockReturnValueOnce(first.promise as never).mockReturnValueOnce(second.promise as never)
    const hook = await signedIn()
    let a!: Promise<void>
    let b!: Promise<void>
    act(() => {
      a = hook.result.current.setCachePlan(credential.id, max)
    })
    act(() => {
      b = hook.result.current.setCachePlan(credential.id, ultra)
    })
    const settle = async (save: 'a' | 'b', applied: Plan | 'refused') => {
      const [pending, promise] = save === 'a' ? [first, a] : [second, b]
      await act(async () => {
        if (applied === 'refused') {
          pending.reject(new Error('refused'))
          await expect(promise).rejects.toThrow('refused')
        } else {
          server.plan = applied
          pending.resolve(response(held()))
          await promise
        }
      })
    }
    return { result: hook.result, settle }
  }

  const shown = (result: { current: ReturnType<typeof useCliConfigs> }) =>
    result.current.caches[0]?.plan

  it('shows the plan at once and saves it on the sign-in', async () => {
    const saved = deferred<Saved>()
    update.mockReturnValueOnce(saved.promise as never)
    const { result } = await signedIn(null)
    let done!: Promise<void>
    act(() => {
      done = result.current.setCachePlan(credential.id, ultra)
    })
    expect(shown(result)).toEqual(ultra)
    expect(update).toHaveBeenCalledWith({
      path: { id: credential.id },
      body: { plan: ultra },
      throwOnError: true,
    })
    await act(async () => {
      server.plan = ultra
      saved.resolve(response(held()))
      await done
    })
    expect(shown(result)).toEqual(ultra)
  })

  it('covers earlier runs with a top-level coverFrom: since stays, coveredFrom shows at once on the current plan', async () => {
    const saved = deferred<Saved>()
    update.mockReturnValueOnce(saved.promise as never)
    const current = { ...ultra, since: '2026-12-21' } as Plan
    const { result } = await signedIn(current)
    let done!: Promise<void>
    act(() => {
      done = result.current.coverCachePlanFrom(credential.id, '2026-10-01', true)
    })
    expect(shown(result)).toEqual({ ...current, coveredFrom: '2026-10-01' })
    expect(update).toHaveBeenCalledWith({
      path: { id: credential.id },
      body: { coverFrom: '2026-10-01' },
      throwOnError: true,
    })
    await act(async () => {
      server.plan = { ...current, coveredFrom: '2026-10-01' } as Plan
      saved.resolve(response(held()))
      await done
    })
    expect(shown(result)).toEqual({ ...current, coveredFrom: '2026-10-01' })
  })

  it('leaves a later plan as it is while covering, and as it was when refused', async () => {
    update.mockRejectedValueOnce(new Error('no'))
    const current = { ...ultra, since: '2026-12-10' } as Plan
    const { result } = await signedIn(current)
    await act(async () => {
      await expect(
        result.current.coverCachePlanFrom(credential.id, '2026-09-01', false),
      ).rejects.toThrow('no')
    })
    expect(shown(result)).toEqual(current)
  })

  it('takes coveredFrom back off when a cover of the current plan is refused', async () => {
    update.mockRejectedValueOnce(new Error('no'))
    const current = { ...ultra, since: '2026-12-21' } as Plan
    const { result } = await signedIn(current)
    await act(async () => {
      await expect(
        result.current.coverCachePlanFrom(credential.id, '2026-10-01', true),
      ).rejects.toThrow('no')
    })
    expect(shown(result)).toEqual(current)
  })

  it('never takes a plan change on its way for the backend’s when a cover succeeds before it is refused', async () => {
    const change = deferred<Saved>()
    const covered = deferred<Saved>()
    update
      .mockReturnValueOnce(change.promise as never)
      .mockReturnValueOnce(covered.promise as never)
    const { result } = await signedIn(pro)
    let a!: Promise<void>
    let b!: Promise<void>
    act(() => {
      a = result.current.setCachePlan(credential.id, ultra)
    })
    act(() => {
      b = result.current.coverCachePlanFrom(credential.id, '2026-09-01', false)
    })
    await act(async () => {
      covered.resolve(response(held()))
      await b
    })
    caches.mockImplementation(() => new Promise(() => {}) as never)
    await act(async () => {
      change.reject(new Error('refused'))
      await expect(a).rejects.toThrow('refused')
    })
    expect(shown(result)).toEqual(pro)
  })

  it('clears a plan with null', async () => {
    update.mockImplementationOnce(async () => {
      server.plan = undefined
      return response(held()) as never
    })
    const { result } = await signedIn(ultra)
    await act(() => result.current.setCachePlan(credential.id, undefined))
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ body: { plan: null } }))
    expect(shown(result)).toBeUndefined()
  })

  it('puts the old plan back when the save is refused', async () => {
    update.mockRejectedValueOnce(new Error('preset unknown'))
    const { result } = await signedIn(null)
    await act(async () => {
      await expect(result.current.setCachePlan(credential.id, ultra)).rejects.toThrow(
        'preset unknown',
      )
    })
    expect(shown(result)).toBeUndefined()
  })

  it('reads the list once when the last save on its way settles, and not before', async () => {
    const { result, settle } = await twoSaves()
    const reads = caches.mock.calls.length
    await settle('a', max)
    expect(caches.mock.calls.length).toBe(reads)
    await settle('b', ultra)
    await waitFor(() => expect(caches.mock.calls.length).toBe(reads + 1))
    expect(shown(result)).toEqual(ultra)
  })

  it('never lets an older save that succeeds last overwrite a newer one, and shows what the backend holds', async () => {
    const { result, settle } = await twoSaves()
    await settle('b', ultra)
    expect(shown(result)).toEqual(ultra)
    await settle('a', ultra)
    expect(shown(result)).toEqual(ultra)
    await waitFor(() => expect(caches).toHaveBeenCalledTimes(2))
    expect(shown(result)).toEqual(ultra)
  })

  it('shows what the backend holds once both succeed out of order and it applied the older last', async () => {
    const { result, settle } = await twoSaves()
    await settle('b', ultra)
    await settle('a', max)
    await waitFor(() => expect(shown(result)).toEqual(max))
  })

  it('keeps the newer plan when an older save fails after it was saved', async () => {
    const { result, settle } = await twoSaves()
    await settle('b', ultra)
    await settle('a', 'refused')
    await waitFor(() => expect(caches).toHaveBeenCalledTimes(2))
    expect(shown(result)).toEqual(ultra)
  })

  it('goes back to the last saved plan when the newest save fails after an older one was saved', async () => {
    const { result, settle } = await twoSaves()
    await settle('a', max)
    await settle('b', 'refused')
    expect(shown(result)).toEqual(max)
    await waitFor(() => expect(caches).toHaveBeenCalledTimes(2))
    expect(shown(result)).toEqual(max)
  })

  it('goes back to the plan read when both saves fail, whichever fails first', async () => {
    const { result, settle } = await twoSaves()
    await settle('a', 'refused')
    expect(shown(result)).toEqual(ultra)
    await settle('b', 'refused')
    expect(shown(result)).toEqual(pro)
  })

  it('shows an older save that succeeds after a newer one failed', async () => {
    const { result, settle } = await twoSaves()
    await settle('b', 'refused')
    expect(shown(result)).toEqual(max)
    await settle('a', max)
    expect(shown(result)).toEqual(max)
    await waitFor(() => expect(caches).toHaveBeenCalledTimes(2))
    expect(shown(result)).toEqual(max)
  })

  it('tells Usage to read again once a plan is saved, and not when it is refused', async () => {
    const changed = vi.fn()
    const off = onUsageChange(changed)
    update
      .mockImplementationOnce(async () => {
        server.plan = max
        return response(held()) as never
      })
      .mockRejectedValueOnce(new Error('no'))
    const { result } = await signedIn()
    await act(() => result.current.setCachePlan(credential.id, max))
    expect(changed).toHaveBeenCalledTimes(1)
    await act(async () => {
      await expect(result.current.setCachePlan(credential.id, ultra)).rejects.toThrow('no')
    })
    expect(changed).toHaveBeenCalledTimes(1)
    off()
  })

  it('keeps the plan being saved through a list read, and rolls back to the plan that read gave', async () => {
    const saving = deferred<Saved>()
    update.mockReturnValueOnce(saving.promise as never)
    const { result } = await signedIn()
    let a!: Promise<void>
    act(() => {
      a = result.current.setCachePlan(credential.id, ultra)
    })
    server.plan = max
    await act(() => result.current.refresh())
    expect(shown(result)).toEqual(ultra)
    await act(async () => {
      saving.reject(new Error('refused'))
      await expect(a).rejects.toThrow('refused')
    })
    expect(shown(result)).toEqual(max)
  })

  it('rolls back to the plan read when a broadcast refreshes the list mid-save', async () => {
    const saving = deferred<Saved>()
    update.mockReturnValueOnce(saving.promise as never)
    const { result } = await signedIn()
    let a!: Promise<void>
    act(() => {
      a = result.current.setCachePlan(credential.id, ultra)
    })
    act(() => socket.emit('cli:auth-status-changed'))
    await waitFor(() => expect(caches).toHaveBeenCalledTimes(2))
    await act(async () => {
      saving.reject(new Error('refused'))
      await expect(a).rejects.toThrow('refused')
    })
    expect(shown(result)).toEqual(pro)
  })

  it('tells Usage to read again on a sign-in broadcast from elsewhere', async () => {
    const changed = vi.fn()
    const off = onUsageChange(changed)
    await signedIn()
    act(() => socket.emit('cli:auth-status-changed'))
    expect(changed).toHaveBeenCalledTimes(1)
    off()
  })
})
