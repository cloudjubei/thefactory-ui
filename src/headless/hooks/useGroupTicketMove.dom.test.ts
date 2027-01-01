import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  getProcessGroupRunTicketMove: vi.fn(),
  retryProcessGroupRunTicketMove: vi.fn(),
}))
vi.mock('../api/generated', async (original) => ({
  ...(await original<typeof import('../api/generated')>()),
  ...api,
}))

import { useGroupTicketMove } from './useGroupTicketMove'

const refused = {
  ticketKey: 'SHOP-412',
  canRetry: true,
  move: { moved: false, status: 'Ready for QA', current: 'In review', reason: 'Refused.' },
}
const moved = {
  ticketKey: 'SHOP-412',
  canRetry: false,
  move: { moved: true, status: 'Ready for QA', current: 'Ready for QA' },
}

const deferred = <T>() => {
  let resolve: (value: T) => void = () => undefined
  let reject: (reason: unknown) => void = () => undefined
  const promise = new Promise<T>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

beforeEach(() => {
  vi.clearAllMocks()
  api.getProcessGroupRunTicketMove.mockResolvedValue({ data: [refused] })
})

const lines = (rows: { badge: { label: string }; line: string }[]) =>
  rows.map((row) => `${row.badge.label}: ${row.line}`)

describe('useGroupTicketMove', () => {
  it('reads the group run’s ticket moves, and again when the run changes', async () => {
    const { result, rerender } = renderHook(({ at }) => useGroupTicketMove('g1', at), {
      initialProps: { at: 1 },
    })
    await waitFor(() =>
      expect(lines(result.current.rows)).toEqual(['Not moved: SHOP-412 is still In review']),
    )
    expect(api.getProcessGroupRunTicketMove).toHaveBeenCalledWith(
      expect.objectContaining({ path: { groupRunId: 'g1' } }),
    )
    api.getProcessGroupRunTicketMove.mockResolvedValue({ data: [moved] })
    rerender({ at: 2 })
    await waitFor(() =>
      expect(lines(result.current.rows)).toEqual(['Moved: SHOP-412 to Ready for QA']),
    )
  })

  it('has no rows while nothing was tried, or when the read fails', async () => {
    api.getProcessGroupRunTicketMove.mockRejectedValue(new Error('down'))
    const { result } = renderHook(() => useGroupTicketMove('g1', 1))
    await waitFor(() => expect(api.getProcessGroupRunTicketMove).toHaveBeenCalled())
    expect(result.current.rows).toEqual([])
  })

  it('shows a retry as moved at once, Moving… on the button, and keeps what the backend answers', async () => {
    const answer = deferred<{ data: unknown[] }>()
    api.retryProcessGroupRunTicketMove.mockReturnValue(answer.promise)
    const { result } = renderHook(() => useGroupTicketMove('g1', 1))
    await waitFor(() => expect(result.current.rows).toHaveLength(1))
    act(() => result.current.retry())
    expect(lines(result.current.rows)).toEqual(['Moved: SHOP-412 to Ready for QA'])
    expect(result.current.retrying).toBe(true)
    expect(api.retryProcessGroupRunTicketMove).toHaveBeenCalledWith(
      expect.objectContaining({ path: { groupRunId: 'g1' } }),
    )
    await act(async () => answer.resolve({ data: [moved] }))
    expect(result.current.retrying).toBe(false)
    expect(lines(result.current.rows)).toEqual(['Moved: SHOP-412 to Ready for QA'])
    expect(result.current.error).toBeNull()
  })

  it('puts a failed retry back with the red line', async () => {
    api.retryProcessGroupRunTicketMove.mockRejectedValue({ response: { status: 409 } })
    const { result } = renderHook(() => useGroupTicketMove('g1', 1))
    await waitFor(() => expect(result.current.rows).toHaveLength(1))
    await act(async () => result.current.retry())
    expect(result.current.retrying).toBe(false)
    expect(lines(result.current.rows)).toEqual(['Not moved: SHOP-412 is still In review'])
    expect(result.current.error).toBe('Retry failed. SHOP-412 is still In review.')
  })

  it('says the retry failed when the tracker refused again', async () => {
    const again = { ...refused, move: { ...refused.move, reason: 'Refused again.' } }
    api.retryProcessGroupRunTicketMove.mockResolvedValue({ data: [again] })
    const { result } = renderHook(() => useGroupTicketMove('g1', 1))
    await waitFor(() => expect(result.current.rows).toHaveLength(1))
    await act(async () => result.current.retry())
    expect(result.current.rows[0]?.reason).toBe('Refused again.')
    expect(result.current.error).toBe('Retry failed. SHOP-412 is still In review.')
  })

  it('clears the red line on the next retry', async () => {
    api.retryProcessGroupRunTicketMove.mockRejectedValueOnce(new Error('down'))
    const { result } = renderHook(() => useGroupTicketMove('g1', 1))
    await waitFor(() => expect(result.current.rows).toHaveLength(1))
    await act(async () => result.current.retry())
    expect(result.current.error).not.toBeNull()
    api.retryProcessGroupRunTicketMove.mockReturnValue(new Promise(() => undefined))
    act(() => result.current.retry())
    expect(result.current.error).toBeNull()
  })
})
