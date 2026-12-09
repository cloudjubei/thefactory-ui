import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GROUP_SIGN_OFF_READ_RETRY_MS } from '../utils/groupSignOffConstants'

const mocks = vi.hoisted(() => ({
  readGroupSignOff: vi.fn(),
  auth: { token: 'token' as string | null },
  ws: { on: vi.fn(() => () => {}), onReconnect: vi.fn(() => () => {}) },
}))

vi.mock('../api/groupSignOffApi', () => ({ readGroupSignOff: mocks.readGroupSignOff }))
vi.mock('../api/AuthContext', () => ({ useAuth: () => ({ token: mocks.auth.token }) }))
vi.mock('../api/ApiContext', () => ({
  useApi: () => ({ ws: mocks.ws, client: 'web', apiBaseUrl: '', sendFileFromUri: undefined }),
}))
vi.mock('../contexts/ProjectsContext', () => ({ useProjects: () => ({ allProjects: [] }) }))

import { useGroupSignOff } from './useGroupSignOff'

const [FIRST_WAIT, SECOND_WAIT] = GROUP_SIGN_OFF_READ_RETRY_MS as [number, number]

const flush = () => act(() => vi.advanceTimersByTimeAsync(0))
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

beforeEach(() => {
  vi.useFakeTimers()
  mocks.readGroupSignOff.mockReset()
  mocks.readGroupSignOff.mockRejectedValue(new Error('Offline'))
  mocks.auth.token = 'token'
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useGroupSignOff', () => {
  it('retries a failed read while mounted and stops once unmounted', async () => {
    const { result, unmount } = renderHook(() => useGroupSignOff('g1'))
    await flush()
    expect(result.current.readError).toBe('Offline')
    expect(mocks.readGroupSignOff).toHaveBeenCalledTimes(1)

    await advance(FIRST_WAIT - 1)
    expect(mocks.readGroupSignOff).toHaveBeenCalledTimes(1)
    await advance(1)
    expect(mocks.readGroupSignOff).toHaveBeenCalledTimes(2)

    unmount()
    await advance(SECOND_WAIT * 10)
    expect(mocks.readGroupSignOff).toHaveBeenCalledTimes(2)
  })

  it.each([
    { label: 'signed out', token: null, groupRunId: 'g1' },
    { label: 'no group run', token: 'token', groupRunId: undefined },
  ])('reads and retries nothing when $label', async ({ token, groupRunId }) => {
    mocks.auth.token = token
    renderHook(() => useGroupSignOff(groupRunId))
    await flush()
    await advance(SECOND_WAIT * 10)
    expect(mocks.readGroupSignOff).not.toHaveBeenCalled()
  })
})
