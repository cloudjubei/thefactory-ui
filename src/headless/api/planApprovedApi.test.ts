import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  post: vi.fn(),
  getConfig: vi.fn(() => ({ baseURL: 'http://backend' })),
}))

vi.mock('./generated/client.gen', () => ({ client }))

import { sendPlanApprovedDismissal } from './planApprovedApi'

beforeEach(() => {
  client.post.mockReset()
  client.post.mockResolvedValue({ data: {} })
})

describe('sendPlanApprovedDismissal', () => {
  it('keeps a story’s dismissal on its implementation run', async () => {
    await sendPlanApprovedDismissal({ runId: 'impl-1', on: 'run' })
    expect(client.post).toHaveBeenCalledTimes(1)
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/process-runs/{runId}/plan-approved/dismiss',
        path: { runId: 'impl-1' },
        throwOnError: true,
      }),
    )
  })

  it('keeps a group’s dismissal on its group run', async () => {
    await sendPlanApprovedDismissal({ runId: 'g1', on: 'group-run' })
    expect(client.post).toHaveBeenCalledTimes(1)
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/process-group-runs/{groupRunId}/plan-approved/dismiss',
        path: { groupRunId: 'g1' },
        throwOnError: true,
      }),
    )
  })

  it('fails when the host refuses it', async () => {
    client.post.mockRejectedValueOnce(new Error('404'))
    await expect(sendPlanApprovedDismissal({ runId: 'gone', on: 'run' })).rejects.toThrow('404')
  })
})
