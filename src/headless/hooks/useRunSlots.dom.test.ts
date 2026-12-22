import { cleanup, renderHook, waitFor, act } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GetProcessRunSlotsResponse } from '../api/generated/types.gen'

const api = vi.hoisted(() => ({ read: vi.fn() }))
vi.mock('../api/workQueueApi', () => ({
  readProcessRunSlots: api.read,
}))

import { RUN_SLOTS_POLL_MS } from '../utils/runSlotsConstants'
import { useRunSlots } from './useRunSlots'

type Row = GetProcessRunSlotsResponse['waiting'][number]

const row = (runId: string, position: number): Row => ({
  runId,
  scope: { kind: 'project', projectId: 'thefactory-ui' },
  projectId: 'thefactory-ui',
  title: runId,
  position,
})

const QUEUED: GetProcessRunSlotsResponse = {
  cap: 10,
  working: 7,
  waiting: [row('run-a', 1), row('run-b', 2)],
  planningWaiting: [],
}

const LEFT: GetProcessRunSlotsResponse = {
  cap: 10,
  working: 8,
  waiting: [row('run-a', 1)],
  planningWaiting: [],
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((done, fail) => {
    resolve = done
    reject = fail
  })
  return { promise, resolve, reject }
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.useRealTimers()
})

describe('useRunSlots', () => {
  it('is loading with no count until the first read settles', () => {
    api.read.mockReturnValue(deferred<GetProcessRunSlotsResponse>().promise)
    const { result } = renderHook(() => useRunSlots('run-b'))
    expect(result.current.loading).toBe(true)
    expect(result.current.chip).toBeUndefined()
  })

  it('shows an error and no count when the first read fails', async () => {
    api.read.mockRejectedValueOnce(new Error('down'))
    const { result } = renderHook(() => useRunSlots('run-b'))
    await waitFor(() => expect(result.current.error).toBe('down'))
    expect(result.current.chip).toBeUndefined()
    expect(result.current.loading).toBe(false)
  })

  it('drops a response that started before a newer read', async () => {
    const first = deferred<GetProcessRunSlotsResponse>()
    const newer = deferred<GetProcessRunSlotsResponse>()
    api.read.mockReturnValueOnce(first.promise).mockReturnValueOnce(newer.promise)
    const { result } = renderHook(() => useRunSlots('run-b'))
    act(() => result.current.refresh())
    await act(async () => {
      newer.resolve(LEFT)
      await newer.promise
    })
    await act(async () => {
      first.resolve(QUEUED)
      await first.promise
    })
    expect(result.current.chip?.label).toBe('8/10')
    expect(result.current.chip?.place).toBeUndefined()
  })

  it('keeps the last place when a later read fails', async () => {
    api.read.mockResolvedValueOnce(QUEUED)
    const { result } = renderHook(() => useRunSlots('run-b'))
    await waitFor(() => expect(result.current.chip?.place).toBe('2nd in line'))
    api.read.mockRejectedValueOnce(new Error('down'))
    act(() => result.current.refresh())
    await waitFor(() => expect(result.current.error).toBe('down'))
    expect(result.current.chip?.label).toBe('7/10 · 2nd in line')
    expect(result.current.panel.waiting.map((row) => row.runId)).toEqual(['run-a', 'run-b'])
    expect(result.current.loading).toBe(false)
  })

  it('clears the place when a successful read no longer lists the run', async () => {
    api.read.mockResolvedValueOnce(QUEUED)
    const { result } = renderHook(() => useRunSlots('run-b'))
    await waitFor(() => expect(result.current.chip?.place).toBe('2nd in line'))
    api.read.mockResolvedValueOnce(LEFT)
    act(() => result.current.refresh())
    await waitFor(() => expect(result.current.chip?.label).toBe('8/10'))
    expect(result.current.chip?.place).toBeUndefined()
    expect(result.current.error).toBeUndefined()
  })

  it('reads again on its own interval', async () => {
    vi.useFakeTimers()
    api.read.mockResolvedValue(QUEUED)
    renderHook(() => useRunSlots('run-b'))
    await act(async () => {
      await Promise.resolve()
    })
    expect(api.read).toHaveBeenCalledTimes(1)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(RUN_SLOTS_POLL_MS)
    })
    expect(api.read).toHaveBeenCalledTimes(2)
  })
})
