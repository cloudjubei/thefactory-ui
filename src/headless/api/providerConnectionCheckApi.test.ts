import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({ post: vi.fn() }))

vi.mock('./generated/client.gen', () => ({ client }))

import { checkProviderConnection } from './providerConnectionCheckApi'

beforeEach(() => client.post.mockReset())

describe('checkProviderConnection', () => {
  it('asks the registry check of the connection, its id encoded, and hands back what it found', async () => {
    client.post.mockResolvedValueOnce({ data: { ok: true, username: 'kc' } })
    expect(await checkProviderConnection('npm 1')).toEqual({ ok: true, username: 'kc' })
    expect(client.post).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/v1/provider-connections/{id}/check',
        path: { id: 'npm 1' },
        throwOnError: true,
      }),
    )
  })
})
