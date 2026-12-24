import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { AxiosHeaders, type AxiosResponse } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  checkCliAuthStatus,
  deleteCliAuthCache,
  listCliAgentSubscriptionWindows,
  listCliAuthCaches,
  listCliCapabilityScorecards,
  listCliImageVersions,
  checkCliImageUpdates,
  readCliPlanUsage,
  startCliImageUpdate,
  updateCliAuthCache,
} from '../api/generated'
import type { CliAgentSubscriptionWindowEntry, CliPlanUsageReadData } from '../api/generated'
import type { WsConnectionState } from '../api/WsClient'
import { onUsageChange } from '../hooks/usageChangesStore'
import { CLI_PLAN_READ_WAIT_MS } from '../utils/cliLoginCheckConstants'
import { cliLoginCheckBusy } from '../utils/cliLoginCheckUtils'
import { CliConfigsProvider, useCliConfigs } from './CliConfigsContext'

const auth = vi.hoisted(() => ({ token: 'test' as string | null }))
const socket = vi.hoisted(() => {
  const handlers = new Map<string, Set<(data?: unknown) => void>>()
  return {
    handlers,
    state: 'open' as WsConnectionState,
    emit: (event: string, data?: unknown) => handlers.get(event)?.forEach((h) => h(data)),
  }
})

vi.mock('../api', () => {
  const ws = {
    on: (event: string, handler: (data?: unknown) => void) => {
      const set = socket.handlers.get(event) ?? new Set()
      socket.handlers.set(event, set)
      set.add(handler)
      return () => {
        set.delete(handler)
      }
    },
  }
  return {
    useApi: () => ({ ws, wsState: socket.state }),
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
  startCliImageUpdate: vi.fn(),
  checkCliImageUpdates: vi.fn(async () => ({ data: { images: [], docker: 'missing' } })),
  checkCliAuthStatus: vi.fn(),
  readCliPlanUsage: vi.fn(),
}))

const windows = vi.mocked(listCliAgentSubscriptionWindows)
const imageVersions = vi.mocked(listCliImageVersions)
const startUpdate = vi.mocked(startCliImageUpdate)
const checkImages = vi.mocked(checkCliImageUpdates)
const scorecards = vi.mocked(listCliCapabilityScorecards)
const caches = vi.mocked(listCliAuthCaches)
const update = vi.mocked(updateCliAuthCache)
const signInCheck = vi.mocked(checkCliAuthStatus)
const planRead = vi.mocked(readCliPlanUsage)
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

describe('CLI image builds', () => {
  const stale = {
    cli: 'codex' as const,
    image: 'factory/codex',
    installed: '1.0.0',
    latest: '2.0.0',
    latestCheckedAt: '2026-12-21T00:00:00.000Z',
    state: 'update-available' as const,
  }
  const building = {
    ...stale,
    state: 'updating' as const,
    update: {
      updateId: 'u1',
      cli: 'codex' as const,
      targetVersion: '2.0.0',
      status: 'building' as const,
      startedAt: '2026-12-21T00:00:00.000Z',
      logTail: '',
    },
  }

  beforeEach(() => {
    vi.resetAllMocks()
    caches.mockResolvedValue(response([credential]))
    windows.mockResolvedValue(response([]))
    imageVersions.mockResolvedValue(response({ images: [stale], docker: 'ok' }) as never)
    checkImages.mockResolvedValue(response({ images: [stale], docker: 'ok' }) as never)
    scorecards.mockResolvedValue(response([]) as never)
  })

  async function loaded() {
    const hook = renderHook(useCliConfigs, { wrapper: CliConfigsProvider })
    await waitFor(() => expect(hook.result.current.cliImageVersions).toEqual([stale]))
    return hook
  }

  it('flips the row to building before the start request returns', async () => {
    const started = deferred<AxiosResponse<{ updateId: string }>>()
    startUpdate.mockReturnValueOnce(started.promise as never)
    const { result } = await loaded()
    let done!: Promise<string>
    act(() => {
      done = result.current.startCliImageBuild('codex')
    })
    expect(result.current.cliImageVersions[0]).toMatchObject({
      state: 'updating',
      update: { status: 'building', targetVersion: '2.0.0' },
    })
    expect(result.current.cliImageVersions[0]?.update?.phase).toBeUndefined()
    await act(async () => {
      started.resolve(response({ updateId: 'u1' }))
      await done
    })
    expect(result.current.cliImageVersions[0]?.update?.updateId).toBe('u1')
  })

  it('puts the row back when the start request fails', async () => {
    startUpdate.mockRejectedValueOnce(new Error('no docker'))
    const { result } = await loaded()
    await act(async () => {
      await expect(result.current.startCliImageBuild('codex')).rejects.toThrow('no docker')
    })
    expect(result.current.cliImageVersions[0]).toEqual(stale)
  })

  it('applies phase, chunk, completed and error in place without a reload per event', async () => {
    startUpdate.mockResolvedValueOnce(response({ updateId: 'u1' }) as never)
    const { result } = await loaded()
    const reads = imageVersions.mock.calls.length
    await act(async () => {
      await result.current.startCliImageBuild('codex')
    })
    expect(imageVersions.mock.calls.length).toBe(reads)

    act(() =>
      socket.emit('cli:image-update', {
        updateId: 'u1',
        cli: 'codex',
        type: 'phase',
        event: { updateId: 'u1', phase: 'verifying' },
      }),
    )
    expect(result.current.cliImageVersions[0]?.update?.phase).toBe('verifying')

    act(() =>
      socket.emit('cli:image-update', {
        updateId: 'u1',
        cli: 'codex',
        type: 'chunk',
        event: { updateId: 'u1', chunk: 'Step 4/12\n' },
      }),
    )
    expect(result.current.cliImageBuildOutput.u1).toBe('Step 4/12\n')
    expect(imageVersions.mock.calls.length).toBe(reads)

    act(() =>
      socket.emit('cli:image-update', {
        updateId: 'u1',
        cli: 'codex',
        type: 'completed',
        event: { updateId: 'u1', installedVersion: '2.0.0' },
      }),
    )
    expect(result.current.cliImageVersions[0]).toMatchObject({
      state: 'up-to-date',
      installed: '2.0.0',
      update: { status: 'succeeded' },
    })
    expect(imageVersions.mock.calls.length).toBe(reads)
  })

  it('shows a build error in place', async () => {
    startUpdate.mockResolvedValueOnce(response({ updateId: 'u1' }) as never)
    const { result } = await loaded()
    await act(async () => {
      await result.current.startCliImageBuild('codex')
    })
    act(() =>
      socket.emit('cli:image-update', {
        updateId: 'u1',
        cli: 'codex',
        type: 'error',
        event: { updateId: 'u1', error: 'verify failed' },
      }),
    )
    expect(result.current.cliImageVersions[0]?.update).toMatchObject({
      status: 'failed',
      error: 'verify failed',
    })
  })

  it('does not let a late or overtaken reload remove the building view', async () => {
    const late = deferred<AxiosResponse<{ images: (typeof stale)[]; docker: 'ok' }>>()
    const newer = deferred<AxiosResponse<{ images: (typeof building)[]; docker: 'ok' }>>()
    const { result } = await loaded()
    startUpdate.mockResolvedValueOnce(response({ updateId: 'u1' }) as never)
    await act(async () => {
      await result.current.startCliImageBuild('codex')
    })
    act(() =>
      socket.emit('cli:image-update', {
        updateId: 'u1',
        cli: 'codex',
        type: 'phase',
        event: { updateId: 'u1', phase: 'promoting' },
      }),
    )

    imageVersions.mockReturnValueOnce(late.promise as never)
    act(() =>
      socket.emit('cli:image-update', {
        updateId: 'unknown',
        cli: 'claude-code',
        type: 'phase',
        event: { updateId: 'unknown', phase: 'building' },
      }),
    )
    imageVersions.mockReturnValueOnce(newer.promise as never)
    act(() =>
      socket.emit('cli:image-update', {
        updateId: 'unknown-2',
        cli: 'claude-code',
        type: 'phase',
        event: { updateId: 'unknown-2', phase: 'verifying' },
      }),
    )
    await act(async () => {
      late.resolve(response({ images: [stale], docker: 'ok' }))
      await late.promise
    })
    expect(result.current.cliImageVersions[0]?.state).toBe('updating')
    expect(result.current.cliImageVersions[0]?.update?.phase).toBe('promoting')

    await act(async () => {
      newer.resolve(
        response({
          images: [{ ...building, update: { ...building.update, phase: 'building' } }],
          docker: 'ok',
        }),
      )
      await newer.promise
    })
    expect(result.current.cliImageVersions[0]?.state).toBe('updating')
    expect(result.current.cliImageVersions[0]?.update?.phase).toBe('promoting')
  })

  it('keeps at most one list reload in flight while events arrive', async () => {
    const pending = deferred<AxiosResponse<{ images: (typeof building)[]; docker: 'ok' }>>()
    const { result } = await loaded()
    const reads = imageVersions.mock.calls.length
    imageVersions.mockReturnValue(pending.promise as never)
    act(() => {
      socket.emit('cli:image-update', {
        updateId: 'other',
        cli: 'claude-code',
        type: 'phase',
        event: { updateId: 'other', phase: 'building' },
      })
      socket.emit('cli:image-update', {
        updateId: 'other',
        cli: 'claude-code',
        type: 'chunk',
        event: { updateId: 'other', chunk: 'a' },
      })
      socket.emit('cli:image-update', {
        updateId: 'other',
        cli: 'claude-code',
        type: 'phase',
        event: { updateId: 'other', phase: 'verifying' },
      })
    })
    expect(imageVersions.mock.calls.length).toBe(reads + 1)
    await act(async () => {
      pending.resolve(response({ images: [building], docker: 'ok' }))
      await pending.promise
    })
    expect(result.current.cliImagesLoading).toBe(false)
  })

  it('does not start an image check while a list reload is in flight', async () => {
    const pending = deferred<AxiosResponse<{ images: (typeof building)[]; docker: 'ok' }>>()
    const { result } = await loaded()
    const reads = imageVersions.mock.calls.length
    const checks = checkImages.mock.calls.length
    imageVersions.mockReturnValue(pending.promise as never)
    act(() => {
      socket.emit('cli:image-update', {
        updateId: 'other',
        cli: 'claude-code',
        type: 'phase',
        event: { updateId: 'other', phase: 'building' },
      })
    })
    expect(imageVersions.mock.calls.length).toBe(reads + 1)
    act(() => {
      void result.current.checkCliImages()
    })
    expect(checkImages.mock.calls.length).toBe(checks)
    await act(async () => {
      pending.resolve(response({ images: [building], docker: 'ok' }))
      await pending.promise
    })
  })
})

describe('Check now on a CLI login', () => {
  const authStatus = {
    authenticated: true,
    checkedAt: '2026-12-23T10:00:00.000Z',
    source: 'probe' as const,
  }
  const signedIn = { ...credential, authStatus }
  const asked = { body: { credentialId: credential.id }, throwOnError: true }
  const answered = { credentialId: credential.id, cli: 'codex', joined: false }
  const settled = (
    outcome: CliPlanUsageReadData['outcome'],
    detail?: string,
  ): CliPlanUsageReadData => ({
    credentialId: credential.id,
    cli: 'codex',
    outcome,
    ...(detail ? { detail } : {}),
  })

  beforeEach(() => {
    vi.resetAllMocks()
    caches.mockResolvedValue(response([credential]))
    windows.mockResolvedValue(response([]))
    signInCheck.mockResolvedValue(response(authStatus) as never)
    planRead.mockResolvedValue(response(answered) as never)
  })

  afterEach(() => {
    socket.state = 'open'
    vi.useRealTimers()
  })

  async function loaded() {
    const hook = renderHook(useCliConfigs, { wrapper: CliConfigsProvider })
    await waitFor(() => expect(hook.result.current.isLoaded).toBe(true))
    return hook
  }

  const checkOf = (result: { current: ReturnType<typeof useCliConfigs> }) =>
    result.current.cliLoginChecks[credential.id]

  /** Lets every answered request, and the work after it, run without moving a clock. */
  async function flushed() {
    for (let turn = 0; turn < 10; turn += 1) await act(async () => {})
  }

  it('starts the sign-in check and the plan read together, busy at once', async () => {
    const { result } = await loaded()
    act(() => result.current.checkCliLogin(credential.id))
    expect(cliLoginCheckBusy(checkOf(result))).toBe(true)
    expect(signInCheck).toHaveBeenCalledWith(asked)
    expect(planRead).toHaveBeenCalledWith(asked)
  })

  it('shows the sign-in result as it comes and stays busy until the backend says the read settled', async () => {
    const signIn = deferred<AxiosResponse<typeof authStatus>>()
    signInCheck.mockReturnValueOnce(signIn.promise as never)
    const { result } = await loaded()
    act(() => result.current.checkCliLogin(credential.id))
    caches.mockResolvedValue(response([signedIn]))
    await act(async () => {
      signIn.resolve(response(authStatus))
      await signIn.promise
    })
    await waitFor(() => expect(result.current.caches).toEqual([signedIn]))
    await waitFor(() => expect(checkOf(result)?.signInChecking).toBe(false))
    expect(cliLoginCheckBusy(checkOf(result))).toBe(true)

    windows.mockResolvedValue(response([snapshot]))
    const reads = windows.mock.calls.length
    act(() => socket.emit('cli:plan-usage-read', settled('read')))
    expect(cliLoginCheckBusy(checkOf(result))).toBe(false)
    expect(checkOf(result)?.planNotRead).toBeUndefined()
    await waitFor(() => expect(result.current.subscriptionWindows).toEqual([snapshot]))
    expect(windows.mock.calls.length).toBe(reads + 1)
  })

  it('joins its own check when pressed again while busy, and starts afresh once it is done', async () => {
    const { result } = await loaded()
    act(() => result.current.checkCliLogin(credential.id))
    act(() => result.current.checkCliLogin(credential.id))
    expect(signInCheck).toHaveBeenCalledTimes(1)
    expect(planRead).toHaveBeenCalledTimes(1)

    act(() => socket.emit('cli:plan-usage-read', settled('read')))
    await waitFor(() => expect(cliLoginCheckBusy(checkOf(result))).toBe(false))
    act(() => result.current.checkCliLogin(credential.id))
    expect(signInCheck).toHaveBeenCalledTimes(2)
    expect(planRead).toHaveBeenCalledTimes(2)
  })

  it('says why the plan usage was not read, and clears the line on the next Check now', async () => {
    const { result } = await loaded()
    act(() => result.current.checkCliLogin(credential.id))
    act(() =>
      socket.emit('cli:plan-usage-read', settled('failed', 'The CLI did not start in time.')),
    )
    expect(checkOf(result)?.planNotRead).toEqual({
      text: 'Plan usage not read: The CLI did not start in time.',
      tone: 'error',
    })
    await waitFor(() => expect(cliLoginCheckBusy(checkOf(result))).toBe(false))

    act(() => result.current.checkCliLogin(credential.id))
    expect(checkOf(result)?.planNotRead).toBeUndefined()
  })

  it('takes the word of a read that settles before its ask is answered', async () => {
    planRead.mockImplementationOnce(async () => {
      socket.emit(
        'cli:plan-usage-read',
        settled('not-reported', 'Codex reports plan usage only on chat turns.'),
      )
      return response(answered) as never
    })
    const { result } = await loaded()
    await act(async () => result.current.checkCliLogin(credential.id))
    await waitFor(() => expect(cliLoginCheckBusy(checkOf(result))).toBe(false))
    expect(checkOf(result)?.planNotRead).toEqual({
      text: 'Plan usage not read: Codex reports plan usage only on chat turns.',
      tone: 'muted',
    })
  })

  it('takes no word that names no login', async () => {
    const { result } = await loaded()
    act(() => result.current.checkCliLogin(credential.id))
    await waitFor(() => expect(checkOf(result)?.signInChecking).toBe(false))
    const reads = windows.mock.calls.length
    act(() => {
      socket.emit('cli:plan-usage-read')
      socket.emit('cli:plan-usage-read', { outcome: 'failed' })
    })
    expect(checkOf(result)?.planReading).toBe(true)
    expect(windows.mock.calls.length).toBe(reads)
  })

  it.each([
    [
      'a refusal',
      Object.assign(new Error('Request failed with status code 404'), {
        isAxiosError: true,
        response: { status: 404, data: { error: "CLI login 'codex-login' not found." } },
      }),
      "Plan usage not read: CLI login 'codex-login' not found.",
    ],
    [
      'a backend it cannot reach',
      Object.assign(new Error('Network Error'), { isAxiosError: true, code: 'ERR_NETWORK' }),
      'Plan usage not read: Could not reach the backend. Check that it is running and reachable.',
    ],
  ])('ends the plan read on %s and says so', async (_, error, text) => {
    planRead.mockRejectedValueOnce(error)
    const { result } = await loaded()
    await act(async () => result.current.checkCliLogin(credential.id))
    await waitFor(() => expect(cliLoginCheckBusy(checkOf(result))).toBe(false))
    expect(checkOf(result)?.planNotRead).toEqual({ text, tone: 'error' })
  })

  it('takes no refusal of an earlier press once Check now was pressed again', async () => {
    const first = deferred<AxiosResponse<typeof answered>>()
    planRead.mockReturnValueOnce(first.promise as never)
    const { result, rerender } = await loaded()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    act(() => result.current.checkCliLogin(credential.id))
    await flushed()
    socket.state = 'closed'
    rerender()
    socket.state = 'open'
    rerender()
    act(() => result.current.checkCliLogin(credential.id))
    expect(planRead).toHaveBeenCalledTimes(2)

    await act(async () => {
      first.reject(new Error('Request failed with status code 500'))
      await first.promise.catch(() => undefined)
    })
    await flushed()
    expect(checkOf(result)).toEqual({ signInChecking: false, planReading: true })
    act(() => vi.advanceTimersByTime(CLI_PLAN_READ_WAIT_MS))
    expect(checkOf(result)?.planReading).toBe(false)
  })

  it('ends its sign-in check when that check fails', async () => {
    signInCheck.mockRejectedValueOnce(
      Object.assign(new Error('Network Error'), { isAxiosError: true, code: 'ERR_NETWORK' }),
    )
    const { result } = await loaded()
    await act(async () => result.current.checkCliLogin(credential.id))
    await waitFor(() => expect(checkOf(result)?.signInChecking).toBe(false))
    act(() => socket.emit('cli:plan-usage-read', settled('read')))
    expect(cliLoginCheckBusy(checkOf(result))).toBe(false)
  })

  it('stops waiting 7 min + 60 s + 30 s after the press, the longest a read can take and a margin, and reads the windows again', async () => {
    const { result } = await loaded()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    act(() => result.current.checkCliLogin(credential.id))
    act(() => vi.advanceTimersByTime(509_999))
    expect(checkOf(result)?.planReading).toBe(true)
    const reads = windows.mock.calls.length

    act(() => vi.advanceTimersByTime(1))
    expect(checkOf(result)?.planReading).toBe(false)
    expect(checkOf(result)?.planNotRead).toBeUndefined()
    expect(windows.mock.calls.length).toBe(reads + 1)
    await flushed()
    expect(cliLoginCheckBusy(checkOf(result))).toBe(false)
  })

  it('does not stop waiting later for a read that settled', async () => {
    const { result } = await loaded()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    act(() => result.current.checkCliLogin(credential.id))
    act(() => socket.emit('cli:plan-usage-read', settled('read')))
    await flushed()
    expect(checkOf(result)).toEqual({ signInChecking: false, planReading: false })
    const reads = windows.mock.calls.length

    act(() => vi.advanceTimersByTime(CLI_PLAN_READ_WAIT_MS))
    expect(windows.mock.calls.length).toBe(reads)
  })

  it('still says why the plan usage was not read when the word comes after the wait ran out', async () => {
    const { result } = await loaded()
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    act(() => result.current.checkCliLogin(credential.id))
    act(() => vi.advanceTimersByTime(CLI_PLAN_READ_WAIT_MS))
    await flushed()
    expect(cliLoginCheckBusy(checkOf(result))).toBe(false)
    expect(checkOf(result)?.planNotRead).toBeUndefined()

    act(() =>
      socket.emit(
        'cli:plan-usage-read',
        settled('no-reading', 'The check ran, but the CLI reported no plan usage.'),
      ),
    )
    expect(checkOf(result)?.planNotRead).toEqual({
      text: 'Plan usage not read: The check ran, but the CLI reported no plan usage.',
      tone: 'muted',
    })
  })

  it('stops waiting on a reconnect, as its word may have been missed, and reads the windows again', async () => {
    const { result, rerender } = await loaded()
    act(() => result.current.checkCliLogin(credential.id))
    await waitFor(() => expect(checkOf(result)?.signInChecking).toBe(false))
    expect(checkOf(result)?.planReading).toBe(true)
    const reads = windows.mock.calls.length

    socket.state = 'closed'
    rerender()
    socket.state = 'open'
    rerender()
    expect(cliLoginCheckBusy(checkOf(result))).toBe(false)
    await waitFor(() => expect(windows.mock.calls.length).toBe(reads + 1))
  })

  it('still says why the plan usage was not read when the word comes after a reconnect, once', async () => {
    const { result, rerender } = await loaded()
    act(() => result.current.checkCliLogin(credential.id))
    await waitFor(() => expect(checkOf(result)?.signInChecking).toBe(false))
    socket.state = 'closed'
    rerender()
    socket.state = 'open'
    rerender()
    expect(cliLoginCheckBusy(checkOf(result))).toBe(false)
    expect(checkOf(result)?.planNotRead).toBeUndefined()

    const line = { text: 'Plan usage not read: The CLI did not start in time.', tone: 'error' }
    act(() =>
      socket.emit('cli:plan-usage-read', settled('failed', 'The CLI did not start in time.')),
    )
    expect(checkOf(result)?.planNotRead).toEqual(line)
    act(() => socket.emit('cli:plan-usage-read', settled('not-reported', 'Not this time.')))
    expect(checkOf(result)?.planNotRead).toEqual(line)
  })

  it('reads the windows again when a run changes them, twice at most for a burst', async () => {
    const { result } = await loaded()
    const first = deferred<AxiosResponse<CliAgentSubscriptionWindowEntry[]>>()
    windows.mockReturnValueOnce(first.promise).mockResolvedValue(response([snapshot]))
    const reads = windows.mock.calls.length
    const changed = { cli: 'codex', credentialId: credential.id }

    act(() => {
      socket.emit('cli:subscription-windows-changed', changed)
      socket.emit('cli:subscription-windows-changed', changed)
      socket.emit('cli:subscription-windows-changed', { ...changed, credentialId: 'other' })
    })
    expect(windows.mock.calls.length).toBe(reads + 1)
    await act(async () => {
      first.resolve(response([]))
      await first.promise
    })
    await waitFor(() => expect(result.current.subscriptionWindows).toEqual([snapshot]))
    expect(windows.mock.calls.length).toBe(reads + 2)
  })
})
