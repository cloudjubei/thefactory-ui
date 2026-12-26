import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({ post: vi.fn() }))

vi.mock('./generated/client.gen', () => ({ client }))

import { bringInProcessRunPushed } from './processRunBringInPushedApi'

beforeEach(() => client.post.mockReset().mockResolvedValue({ data: { id: 'r 1' } }))

describe('bringInProcessRunPushed', () => {
  it.each([
    { parkedAt: 7, body: { decidedVia: 'mobile', parkedAt: 7 } },
    { parkedAt: undefined, body: { decidedVia: 'mobile' } },
  ])('asks for the stop named, if any ($parkedAt)', async ({ parkedAt, body }) => {
    expect(await bringInProcessRunPushed('r 1', 'mobile', parkedAt)).toEqual({ id: 'r 1' })
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({ url: '/api/v1/process-runs/r%201/bring-in-pushed', body }),
    )
  })
})
