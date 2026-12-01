import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BackgroundJobView } from '../utils/backgroundJobRowTypes'
import { BACKGROUND_JOBS_POLL_MS } from '../utils/backgroundJobRowConstants'

const api = vi.hoisted(() => ({
  readBackgroundJobs: vi.fn(),
  cancelRunningBackgroundJob: vi.fn(),
}))

vi.mock('../api/backgroundJobsApi', () => api)

import { BackgroundJobsStore } from './backgroundJobsStore'

const NOW = 1_000_000

const job = (jobId: string, extra: Partial<BackgroundJobView> = {}): BackgroundJobView => ({
  owner: {
    route: 'cli-run',
    agentRunId: 'ar-1',
    chatContextId: 'chat-1',
    projectId: 'p-1',
    processRunId: 'run-1',
  },
  jobId,
  toolName: 'runProjectChecks',
  call: 'runProjectChecks({})',
  status: 'running',
  startedAt: '2026-11-30T11:40:00Z',
  runningForSec: 60,
  ...extra,
})

const cancelledByPerson = (jobId: string) =>
  job(jobId, { status: 'cancelled', endedBy: { by: 'person', reason: 'Wrong branch' } })

const deferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (err: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const refusal = (status: number, error: string) => ({
  isAxiosError: true,
  response: { status, data: { error } },
})

function fakeWs() {
  const reconnects = new Set<() => void>()
  return {
    onReconnect: (handler: () => void) => {
      reconnects.add(handler)
      return () => {
        reconnects.delete(handler)
      }
    },
    reconnect: () => reconnects.forEach((h) => h()),
    held: () => reconnects.size,
  }
}

const releases: Array<() => void> = []

const storeOf = (ws = fakeWs()) => {
  const store = new BackgroundJobsStore(ws, () => NOW)
  const retain = store.retain
  store.retain = (jobId: string) => {
    const release = retain(jobId)
    releases.push(release)
    return release
  }
  return store
}

const ready = async (store: BackgroundJobsStore, jobId = 'job-1') => {
  const release = store.retain(jobId)
  await vi.waitFor(() => expect(store.snapshot(jobId).read).toBe(true))
  return release
}

beforeEach(() => {
  api.readBackgroundJobs.mockReset()
  api.cancelRunningBackgroundJob.mockReset()
})

afterEach(() => {
  releases.splice(0).forEach((release) => release())
  vi.useRealTimers()
})

describe('BackgroundJobsStore', () => {
  it('reads the jobs once for every row that holds one, and keeps a job’s snapshot until it changes', async () => {
    api.readBackgroundJobs.mockResolvedValue([job('job-1'), job('job-2')])
    const store = storeOf()
    const listener = vi.fn()
    store.listen(listener)
    store.retain('job-1')
    store.retain('job-2')
    await vi.waitFor(() => expect(store.snapshot('job-2').read).toBe(true))
    expect(api.readBackgroundJobs).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalled()
    const first = store.snapshot('job-1')
    expect(first).toEqual({ job: job('job-1'), readAtMs: NOW, read: true, cancel: undefined })
    expect(store.snapshot('job-1')).toBe(first)
  })

  it('knows nothing of a job until it is held and read', () => {
    const store = storeOf()
    expect(store.snapshot('job-9')).toEqual({
      job: undefined,
      readAtMs: undefined,
      read: false,
      cancel: undefined,
    })
  })

  it('reads again while a held job runs, and stops once it ended or no row holds it', async () => {
    vi.useFakeTimers()
    api.readBackgroundJobs.mockResolvedValue([job('job-1')])
    const store = storeOf()
    const release = store.retain('job-1')
    await vi.advanceTimersByTimeAsync(0)
    expect(api.readBackgroundJobs).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(BACKGROUND_JOBS_POLL_MS)
    expect(api.readBackgroundJobs).toHaveBeenCalledTimes(2)
    api.readBackgroundJobs.mockResolvedValue([cancelledByPerson('job-1')])
    await vi.advanceTimersByTimeAsync(BACKGROUND_JOBS_POLL_MS)
    expect(api.readBackgroundJobs).toHaveBeenCalledTimes(3)
    await vi.advanceTimersByTimeAsync(BACKGROUND_JOBS_POLL_MS * 3)
    expect(api.readBackgroundJobs).toHaveBeenCalledTimes(3)

    api.readBackgroundJobs.mockResolvedValue([job('job-1')])
    store.refresh()
    await vi.advanceTimersByTimeAsync(0)
    release()
    await vi.advanceTimersByTimeAsync(BACKGROUND_JOBS_POLL_MS * 3)
    expect(api.readBackgroundJobs).toHaveBeenCalledTimes(4)
  })

  it('reads again for a job the last read did not have, but not twice for one that is gone', async () => {
    api.readBackgroundJobs.mockResolvedValue([job('job-1')])
    const store = storeOf()
    await ready(store, 'job-1')
    const release = await ready(store, 'job-old')
    expect(api.readBackgroundJobs).toHaveBeenCalledTimes(2)
    expect(store.snapshot('job-old').job).toBeUndefined()
    release()
    store.retain('job-old')
    await Promise.resolve()
    expect(api.readBackgroundJobs).toHaveBeenCalledTimes(2)
  })

  it('reads again when the socket comes back, while a row holds a job', async () => {
    api.readBackgroundJobs.mockResolvedValue([job('job-1')])
    const ws = fakeWs()
    const store = storeOf(ws)
    const release = await ready(store)
    ws.reconnect()
    await vi.waitFor(() => expect(api.readBackgroundJobs).toHaveBeenCalledTimes(2))
    release()
    expect(ws.held()).toBe(0)
  })

  it('a cancel reads as cancelling at once, names the job’s owner and the reason, then shows the job as it ended', async () => {
    api.readBackgroundJobs.mockResolvedValue([job('job-1')])
    const store = storeOf()
    await ready(store)
    const answer = deferred<unknown>()
    api.cancelRunningBackgroundJob.mockReturnValue(answer.promise)
    const done = store.cancel('job-1', '  Wrong branch ')
    expect(store.snapshot('job-1').cancel).toEqual({ phase: 'cancelling', reason: 'Wrong branch' })
    expect(api.cancelRunningBackgroundJob).toHaveBeenCalledWith(
      'job-1',
      { route: 'cli-run', agentRunId: 'ar-1', chatContextId: 'chat-1', projectId: 'p-1' },
      'Wrong branch',
    )
    answer.resolve({ outcome: 'cancelled', job: cancelledByPerson('job-1') })
    await done
    expect(store.snapshot('job-1')).toMatchObject({
      job: cancelledByPerson('job-1'),
      cancel: undefined,
    })
  })

  it('sends one cancel however often it is pressed while it is under way', async () => {
    api.readBackgroundJobs.mockResolvedValue([job('job-1')])
    const store = storeOf()
    await ready(store)
    const answer = deferred<unknown>()
    api.cancelRunningBackgroundJob.mockReturnValue(answer.promise)
    const first = store.cancel('job-1', 'a')
    void store.cancel('job-1', 'b')
    void store.cancel('job-1', 'c')
    expect(api.cancelRunningBackgroundJob).toHaveBeenCalledTimes(1)
    answer.resolve({ outcome: 'cancelled', job: cancelledByPerson('job-1') })
    await first
    await store.cancel('job-1', 'd')
    expect(api.cancelRunningBackgroundJob).toHaveBeenCalledTimes(1)
  })

  it('a cancel with no reason gives the default one', async () => {
    api.readBackgroundJobs.mockResolvedValue([job('job-1')])
    api.cancelRunningBackgroundJob.mockReturnValue(new Promise(() => {}))
    const store = storeOf()
    await ready(store)
    void store.cancel('job-1', '   ')
    expect(store.snapshot('job-1').cancel).toEqual({
      phase: 'cancelling',
      reason: 'Not needed any more',
    })
  })

  it('a failed cancel rolls back with why, and may be tried again', async () => {
    api.readBackgroundJobs.mockResolvedValue([job('job-1')])
    const store = storeOf()
    await ready(store)
    api.cancelRunningBackgroundJob.mockRejectedValueOnce(refusal(500, 'Backend down'))
    await store.cancel('job-1', 'Wrong branch')
    expect(store.snapshot('job-1')).toMatchObject({
      job: job('job-1'),
      cancel: { phase: 'failed', reason: 'Wrong branch', error: 'Backend down' },
    })
    api.cancelRunningBackgroundJob.mockResolvedValueOnce({
      outcome: 'cancelled',
      job: cancelledByPerson('job-1'),
    })
    await store.cancel('job-1', 'Wrong branch')
    expect(store.snapshot('job-1').cancel).toBeUndefined()
  })

  it('a cancel that found the job already ended says so, beside how it ended', async () => {
    api.readBackgroundJobs.mockResolvedValue([job('job-1')])
    const store = storeOf()
    await ready(store)
    const finished = job('job-1', { status: 'succeeded', tookSec: 70, result: 'ok' })
    api.cancelRunningBackgroundJob.mockResolvedValue({ outcome: 'already-ended', job: finished })
    await store.cancel('job-1', 'x')
    expect(store.snapshot('job-1')).toMatchObject({
      job: finished,
      cancel: { phase: 'already-ended' },
    })
  })

  it('a cancel no owner has the job for reads as already ended, and the jobs are read again', async () => {
    api.readBackgroundJobs.mockResolvedValue([job('job-1')])
    const store = storeOf()
    await ready(store)
    api.cancelRunningBackgroundJob.mockRejectedValue(refusal(404, 'No background job "job-1"'))
    api.readBackgroundJobs.mockResolvedValue([])
    await store.cancel('job-1', 'x')
    expect(store.snapshot('job-1').cancel).toEqual({ phase: 'already-ended' })
    await vi.waitFor(() => expect(api.readBackgroundJobs).toHaveBeenCalledTimes(2))
  })

  it('drops a read begun before the cancel was answered', async () => {
    api.readBackgroundJobs.mockResolvedValue([job('job-1')])
    const store = storeOf()
    await ready(store)
    const stale = deferred<BackgroundJobView[]>()
    api.readBackgroundJobs.mockReturnValueOnce(stale.promise)
    const reading = store.refresh()
    api.cancelRunningBackgroundJob.mockResolvedValue({
      outcome: 'cancelled',
      job: cancelledByPerson('job-1'),
    })
    await store.cancel('job-1', 'x')
    stale.resolve([job('job-1')])
    await reading
    expect(store.snapshot('job-1').job).toEqual(cancelledByPerson('job-1'))
  })

  it('cancels nothing of a job it has not read running', async () => {
    api.readBackgroundJobs.mockResolvedValue([cancelledByPerson('job-1')])
    const store = storeOf()
    await ready(store)
    await store.cancel('job-1', 'x')
    await store.cancel('job-9', 'x')
    expect(api.cancelRunningBackgroundJob).not.toHaveBeenCalled()
  })

  it('forgets a running job a read no longer lists, and keeps one that ended', async () => {
    api.readBackgroundJobs.mockResolvedValue([job('job-1'), cancelledByPerson('job-2')])
    const store = storeOf()
    await ready(store, 'job-1')
    await ready(store, 'job-2')
    api.readBackgroundJobs.mockResolvedValue([])
    await store.refresh()
    expect(store.snapshot('job-1').job).toBeUndefined()
    expect(store.snapshot('job-2').job).toEqual(cancelledByPerson('job-2'))
  })

  it('keeps the last read when a read fails', async () => {
    api.readBackgroundJobs.mockResolvedValue([job('job-1')])
    const store = storeOf()
    await ready(store)
    api.readBackgroundJobs.mockRejectedValue(new Error('offline'))
    await store.refresh()
    expect(store.snapshot('job-1').job).toEqual(job('job-1'))
  })
})
