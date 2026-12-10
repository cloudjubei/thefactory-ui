import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  post: vi.fn(),
  getConfig: vi.fn(() => ({ baseURL: 'http://backend' })),
}))

vi.mock('./generated/client.gen', () => ({ client }))

import { sendPlanDismissal } from './planDismissalApi'

beforeEach(() => {
  client.post.mockReset()
  client.post.mockResolvedValue({ data: {} })
})

describe('sendPlanDismissal', () => {
  it('keeps a story’s dismissal on its implementation run', async () => {
    await sendPlanDismissal({ runId: 'impl-1', on: 'run' })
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
    await sendPlanDismissal({ runId: 'g1', on: 'group-run' })
    expect(client.post).toHaveBeenCalledTimes(1)
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/process-group-runs/{groupRunId}/plan/dismiss',
        path: { groupRunId: 'g1' },
        throwOnError: true,
      }),
    )
  })

  it('fails when the host refuses it', async () => {
    client.post.mockRejectedValueOnce(new Error('404'))
    await expect(sendPlanDismissal({ runId: 'gone', on: 'run' })).rejects.toThrow('404')
  })
})
