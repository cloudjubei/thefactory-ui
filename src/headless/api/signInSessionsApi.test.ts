import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({ post: vi.fn(), put: vi.fn() }))

vi.mock('./generated/client.gen', () => ({ client }))

import { SIGN_IN_SESSION_ROUTES, sendSignInReturn } from './signInSessionsApi'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

beforeEach(() => {
  client.post.mockReset()
  client.put.mockReset()
  client.post.mockResolvedValue({ data: undefined })
  client.put.mockResolvedValue({ data: undefined })
})

describe('the sign-in calls written by hand', () => {
  it('switch a session to its other way, the id encoded', async () => {
    await SIGN_IN_SESSION_ROUTES.alternative('s 1')
    expect(client.post).toHaveBeenCalledWith({
      url: '/api/v1/sign-in-sessions/s%201/alternative',
      throwOnError: true,
    })
  })

  it('register the return link as JSON', async () => {
    await SIGN_IN_SESSION_ROUTES.returnLink('s/1', 'overseer://sign-in')
    expect(client.put).toHaveBeenCalledWith({
      url: '/api/v1/sign-in-sessions/s%2F1/return-link',
      body: { url: 'overseer://sign-in' },
      headers: JSON_HEADERS,
      throwOnError: true,
    })
  })

  it('hand back the address a provider sent the browser to, answering how it went', async () => {
    client.post.mockResolvedValue({ data: { outcome: 'declined' } })
    await expect(sendSignInReturn('http://localhost:5173/cb?code=1')).resolves.toBe('declined')
    expect(client.post).toHaveBeenCalledWith({
      url: '/api/v1/sign-in-returns',
      body: { address: 'http://localhost:5173/cb?code=1' },
      headers: JSON_HEADERS,
      throwOnError: true,
    })
  })

  it('answer unmatched when no open sign-in was waiting for the address', async () => {
    client.post.mockRejectedValue({ isAxiosError: true, response: { status: 404 } })
    await expect(sendSignInReturn('http://localhost:5173/cb')).resolves.toBe('unmatched')
  })

  it('pass on any other failure', async () => {
    const down = { isAxiosError: true, response: { status: 502 } }
    client.post.mockRejectedValue(down)
    await expect(sendSignInReturn('http://localhost:5173/cb')).rejects.toBe(down)
  })
})
