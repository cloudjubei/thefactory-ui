import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  handlers: [] as Array<() => void>,
  ws: {
    on: (_event: string, handler: () => void) => {
      mocks.handlers.push(handler)
      return () => {}
    },
  },
  list: vi.fn(),
}))

vi.mock('../api/ApiContext', () => ({ useApi: () => ({ ws: mocks.ws, wsState: 'open' }) }))
vi.mock('../api', () => ({ useApi: () => ({ ws: mocks.ws, wsState: 'open' }) }))
vi.mock('../api/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }))
vi.mock('../api/generated', () => ({ listUncoveredSignIns: mocks.list }))
vi.mock('./usageChangesStore', () => ({ onUsageChange: () => () => {} }))

import { useUncoveredSignIns } from './useUncoveredSignIns'

const claude = {
  credentialId: 'c1',
  cli: 'claude-code',
  label: 'Personal',
  calls: 300,
  firstDay: '2026-09-01',
  beforeDay: '2026-10-01',
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.handlers.length = 0
  mocks.list.mockResolvedValue({ data: [claude] })
})
afterEach(cleanup)

describe('useUncoveredSignIns', () => {
  it('reads each sign-in’s uncovered runs by credential', async () => {
    const { result } = renderHook(useUncoveredSignIns)
    await waitFor(() => expect(result.current.bySignIn.c1).toEqual(claude))
  })

  it('drops an answer older than the newest read', async () => {
    const older = deferred<{ data: unknown[] }>()
    const newer = deferred<{ data: unknown[] }>()
    mocks.list.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise)
    const { result } = renderHook(useUncoveredSignIns)
    act(() => mocks.handlers.forEach((h) => h()))
    expect(mocks.list).toHaveBeenCalledTimes(2)
    await act(async () => {
      newer.resolve({ data: [] })
      await newer.promise
    })
    await act(async () => {
      older.resolve({ data: [claude] })
      await older.promise
    })
    expect(result.current.bySignIn).toEqual({})
  })

  it('takes the offer away at once while the save covering the runs is on its way', async () => {
    const saved = deferred<void>()
    const { result } = renderHook(useUncoveredSignIns)
    await waitFor(() => expect(result.current.bySignIn.c1).toBeDefined())
    let covering!: Promise<void>
    act(() => {
      covering = result.current.cover('c1', () => saved.promise)
    })
    expect(result.current.bySignIn.c1).toBeUndefined()
    await act(async () => {
      saved.resolve()
      await covering
    })
    expect(result.current.bySignIn.c1).toBeUndefined()
  })

  it('brings the offer back and throws when the save is refused', async () => {
    const { result } = renderHook(useUncoveredSignIns)
    await waitFor(() => expect(result.current.bySignIn.c1).toBeDefined())
    await act(async () => {
      await expect(
        result.current.cover('c1', () => Promise.reject(new Error('no'))),
      ).rejects.toThrow('no')
    })
    expect(result.current.bySignIn.c1).toEqual(claude)
  })
})
