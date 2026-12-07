import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({ post: vi.fn() }))

vi.mock('./generated/client.gen', () => ({ client }))

import { takeProcessRunStopCause } from './processRunStopCauseApi'

beforeEach(() => {
  client.post.mockReset()
})

describe('takeProcessRunStopCause', () => {
  it('takes a move on the top-level run’s stop and answers what it filed', async () => {
    const taken = { runId: 'r 1', requestId: 'fr1', projectId: 'ui', message: 'Asked ui' }
    client.post.mockResolvedValue({ data: taken })
    expect(await takeProcessRunStopCause('r 1', 'request-from-project')).toEqual(taken)
    expect(client.post).toHaveBeenCalledWith({
      url: '/api/v1/process-runs/r%201/stop-cause',
      body: { move: 'request-from-project' },
      headers: { 'Content-Type': 'application/json' },
      throwOnError: true,
    })
  })

  it('passes a refusal on', async () => {
    client.post.mockRejectedValue(new Error('refused'))
    await expect(takeProcessRunStopCause('r1', 'fix-inline')).rejects.toThrow('refused')
  })
})
