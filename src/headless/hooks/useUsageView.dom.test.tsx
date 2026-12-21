import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const handlers = new Map<string, Set<() => void>>()
  return {
    handlers,
    ws: {
      on: (event: string, handler: () => void) => {
        const set = handlers.get(event) ?? new Set()
        handlers.set(event, set)
        set.add(handler)
        return () => {
          set.delete(handler)
        }
      },
    },
    emit: (event: string) => handlers.get(event)?.forEach((h) => h()),
    getUsageView: vi.fn(),
    token: 'token' as string | null,
  }
})

vi.mock('../api/ApiContext', () => ({ useApi: () => ({ ws: mocks.ws, wsState: 'open' }) }))
vi.mock('../api', () => ({ useApi: () => ({ ws: mocks.ws, wsState: 'open' }) }))
vi.mock('../api/AuthContext', () => ({ useAuth: () => ({ token: mocks.token }) }))
vi.mock('../api/generated', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/generated')>()),
  getUsageView: mocks.getUsageView,
}))

import { USAGE_UPDATED_EVENT } from '../utils/usagePageConstants'
import { announceUsageChange } from './usageChangesStore'
import { loadUsageView, useUsageView } from './useUsageView'

const view = (scope: string, range: string) => ({ data: { scope: { kind: scope }, range } })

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
  mocks.getUsageView.mockReset()
  mocks.handlers.clear()
  mocks.token = 'token'
})
afterEach(cleanup)

describe('loadUsageView', () => {
  it('asks for the scope and range, and returns the view', async () => {
    mocks.getUsageView.mockResolvedValue(view('all', '3m'))
    expect(await loadUsageView('group:g1', '3m')).toEqual({ scope: { kind: 'all' }, range: '3m' })
    expect(mocks.getUsageView).toHaveBeenCalledWith({
      query: { scope: 'group:g1', range: '3m' },
      throwOnError: true,
    })
  })

  it('lets a failed read through', async () => {
    mocks.getUsageView.mockRejectedValue(new Error('down'))
    await expect(loadUsageView('all', '7d')).rejects.toThrow('down')
  })
})

describe('useUsageView', () => {
  it('reads on mount, computing until the view lands', async () => {
    mocks.getUsageView.mockResolvedValue(view('all', '30d'))
    const { result } = renderHook(() => useUsageView('all', '30d'))
    expect(result.current).toMatchObject({ view: undefined, computing: true })
    await waitFor(() => expect(result.current.computing).toBe(false))
    expect(result.current.view).toMatchObject({ range: '30d' })
  })

  it('keeps the last view while a new range is worked out', async () => {
    const later = deferred<ReturnType<typeof view>>()
    mocks.getUsageView.mockResolvedValueOnce(view('all', '30d')).mockReturnValueOnce(later.promise)
    const { result, rerender } = renderHook(({ range }) => useUsageView('all', range), {
      initialProps: { range: '30d' as '30d' | '1y' },
    })
    await waitFor(() => expect(result.current.computing).toBe(false))
    rerender({ range: '1y' })
    await waitFor(() => expect(result.current.computing).toBe(true))
    expect(result.current.view).toMatchObject({ range: '30d' })
    await act(async () => later.resolve(view('all', '1y')))
    expect(result.current).toMatchObject({ computing: false, view: { range: '1y' } })
  })

  it('drops an answer overtaken by a newer read', async () => {
    const slow = deferred<ReturnType<typeof view>>()
    mocks.getUsageView.mockReturnValueOnce(slow.promise).mockResolvedValueOnce(view('all', '7d'))
    const { result, rerender } = renderHook(({ range }) => useUsageView('all', range), {
      initialProps: { range: '1y' as '1y' | '7d' },
    })
    rerender({ range: '7d' })
    await waitFor(() => expect(result.current.view).toMatchObject({ range: '7d' }))
    await act(async () => slow.resolve(view('all', '1y')))
    expect(result.current.view).toMatchObject({ range: '7d' })
  })

  it('words a failed read and keeps the last view', async () => {
    mocks.getUsageView
      .mockResolvedValueOnce(view('all', '30d'))
      .mockRejectedValueOnce(new Error('down'))
    const { result, rerender } = renderHook(({ scope }) => useUsageView(scope, '30d'), {
      initialProps: { scope: 'all' },
    })
    await waitFor(() => expect(result.current.view).toBeDefined())
    rerender({ scope: 'project:p1' })
    await waitFor(() => expect(result.current.error).toBe('down'))
    expect(result.current).toMatchObject({ computing: false, view: { range: '30d' } })
  })

  it('reads again when the summaries are updated', async () => {
    mocks.getUsageView.mockResolvedValue(view('all', '30d'))
    renderHook(() => useUsageView('all', '30d'))
    await waitFor(() => expect(mocks.getUsageView).toHaveBeenCalledTimes(1))
    act(() => mocks.emit(USAGE_UPDATED_EVENT))
    await waitFor(() => expect(mocks.getUsageView).toHaveBeenCalledTimes(2))
  })

  it('reads again when a change on this device is announced, like a plan saved', async () => {
    mocks.getUsageView.mockResolvedValue(view('all', '30d'))
    renderHook(() => useUsageView('all', '30d'))
    await waitFor(() => expect(mocks.getUsageView).toHaveBeenCalledTimes(1))
    act(() => announceUsageChange())
    await waitFor(() => expect(mocks.getUsageView).toHaveBeenCalledTimes(2))
  })

  it('waits for a sign-in before reading', () => {
    mocks.token = null
    const { result } = renderHook(() => useUsageView('all', '30d'))
    expect(mocks.getUsageView).not.toHaveBeenCalled()
    expect(result.current.computing).toBe(false)
  })
})
