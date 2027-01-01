import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEPLOYMENT_RUN_UPDATE_EVENT } from '../utils/deploymentConstants'
import { GROUP_SIGN_OFF_READ_RETRY_MS } from '../utils/groupSignOffConstants'
import type { GroupSignOffData } from '../utils/groupSignOffTypes'

const mocks = vi.hoisted(() => ({
  readGroupSignOff: vi.fn(),
  auth: { token: 'token' as string | null },
  ws: {
    on: vi.fn((_event: string, _listener: (data: unknown) => void) => () => {}),
    onReconnect: vi.fn(() => () => {}),
  },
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

const deploying = {
  groupRunId: 'g1',
  title: 'Work',
  status: 'succeeded',
  canDecide: false,
  canRetry: false,
  canEditOutputs: false,
  tickets: [],
  repos: [],
  outputs: [],
  goingLive: { steps: [], words: '' },
  recordingRequired: false,
  recording: { script: [], extras: [], videos: [] },
  attachments: [],
  leftForYou: { clean: true, needsYou: 0, followUps: 0, changes: 0 },
  deploys: {
    canDeployNow: false,
    legs: [
      {
        legId: 'api',
        projectId: 'api',
        title: 'api',
        deploy: { legId: 'api', projectId: 'api', askedAt: 1, by: 'person', triedAt: 2 },
        progress: { status: 'deploying', deploymentId: 'd-1' },
      },
    ],
  },
} as unknown as GroupSignOffData

describe('useGroupSignOff — its deploys', () => {
  const deploymentNews = () => {
    const calls = mocks.ws.on.mock.calls.filter(([event]) => event === DEPLOYMENT_RUN_UPDATE_EVENT)
    return (data: unknown) => act(() => calls.forEach(([, listener]) => listener(data)))
  }

  it('reads the sign-off again when a deploy it started changes, and not for another', async () => {
    mocks.readGroupSignOff.mockReset()
    mocks.readGroupSignOff.mockResolvedValue(deploying)
    renderHook(() => useGroupSignOff('g1'))
    await flush()
    const reads = mocks.readGroupSignOff.mock.calls.length
    deploymentNews()({ run: { id: 'd-other' } })
    await flush()
    expect(mocks.readGroupSignOff).toHaveBeenCalledTimes(reads)
    deploymentNews()({ run: { id: 'd-1' } })
    await flush()
    expect(mocks.readGroupSignOff).toHaveBeenCalledTimes(reads + 1)
  })
})
