import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}))

vi.mock('./generated/client.gen', () => ({ client }))

import { cancelRunningBackgroundJob, readBackgroundJobs } from './backgroundJobsApi'

const JOB = {
  owner: { route: 'cli-run', agentRunId: 'ar-1', chatContextId: 'chat-1' },
  jobId: 'job-1',
  toolName: 'runProjectChecks',
  call: 'runProjectChecks({})',
  status: 'running',
  startedAt: '2026-11-30T11:40:00Z',
}

beforeEach(() => {
  client.get.mockReset()
  client.post.mockReset()
})

describe('the background job calls', () => {
  it('read the jobs of every running agent, or those a filter names', async () => {
    client.get.mockResolvedValue({ data: [JOB] })
    expect(await readBackgroundJobs()).toEqual([JOB])
    expect(client.get).toHaveBeenCalledWith(
      expect.objectContaining({ url: '/api/v1/background-jobs', throwOnError: true }),
    )
    await readBackgroundJobs({ chatContextId: 'chat-1', status: 'running' })
    expect(client.get).toHaveBeenLastCalledWith(
      expect.objectContaining({ query: { chatContextId: 'chat-1', status: 'running' } }),
    )
  })

  it('cancel a job for the person, naming its owner and their reason', async () => {
    const outcome = { outcome: 'cancelled', job: { ...JOB, status: 'cancelled' } }
    client.post.mockResolvedValue({ data: outcome })
    expect(
      await cancelRunningBackgroundJob(
        'job-1',
        { route: 'cli-run', agentRunId: 'ar-1' },
        'Not needed any more',
      ),
    ).toEqual(outcome)
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/background-jobs/{jobId}/cancel',
        path: { jobId: 'job-1' },
        body: { route: 'cli-run', agentRunId: 'ar-1', reason: 'Not needed any more' },
        throwOnError: true,
      }),
    )
  })
})
