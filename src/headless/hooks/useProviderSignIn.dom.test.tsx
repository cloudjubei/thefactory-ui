import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SignInSessionState } from 'thefactory-tools/types'
import type { GetProviderConnectionResponse } from '../api/generated'

const mocks = vi.hoisted(() => ({
  context: null as unknown,
}))

vi.mock('../contexts/ProviderConnectionsContext', () => ({
  useOptionalProviderConnections: () => mocks.context,
}))

import { useProviderSignIn } from './useProviderSignIn'

const SESSION: SignInSessionState = {
  id: 's1',
  kind: 'provider-connection',
  subject: 'aws',
  title: 'Sign in to AWS',
  status: 'open',
  surface: { kind: 'prompt', url: 'https://signin.aws.amazon.com/x' },
  startedAt: '2026-12-01T10:00:00.000Z',
  expiresAt: '2026-12-01T10:15:00.000Z',
}

const AWS: GetProviderConnectionResponse = {
  id: 'conn-aws',
  name: 'AWS',
  provider: 'aws',
  tokenSource: 'oauth',
  signInEndsAt: '2099-12-01T21:41:00.000Z',
  config: { loginSession: 'arn:aws:iam::123456789012:user/kamil' },
  createdAt: '2026-12-01T09:41:00.000Z',
  updatedAt: '2026-12-01T09:41:00.000Z',
  hasToken: true,
  hasRefreshToken: true,
}

const ENDED = { ...AWS, signInEndsAt: '2026-01-01T00:00:00.000Z' }

function contextWith(connections: GetProviderConnectionResponse[], setup = { aws: true }) {
  const value = {
    connections,
    deleteConnection: vi.fn(async () => {}),
    oauth: {
      setup,
      start: vi.fn(async () => ({ signInId: 'in-1', session: SESSION })),
      read: vi.fn(async () => undefined),
      show: vi.fn(),
      reserve: vi.fn(() => () => {}),
      onReport: vi.fn(() => () => {}),
      onEnded: vi.fn(() => () => {}),
      onReconnect: vi.fn(() => () => {}),
    },
  }
  mocks.context = value
  return value
}

afterEach(cleanup)

beforeEach(() => {
  vi.clearAllMocks()
})

describe('useProviderSignIn', () => {
  it('is unavailable outside the connections, or where the backend has no sign-in', () => {
    mocks.context = null
    expect(renderHook(() => useProviderSignIn('aws')).result.current).toMatchObject({
      available: false,
      view: { kind: 'signed-out' },
    })
    contextWith([], { aws: false })
    expect(renderHook(() => useProviderSignIn('aws')).result.current.available).toBe(false)
    contextWith([])
    expect(renderHook(() => useProviderSignIn('jira')).result.current).toMatchObject({
      spec: undefined,
      available: false,
    })
  })

  it('signs in with the region asked for, showing the start at once and asking once', async () => {
    const ctx = contextWith([])
    const { result } = renderHook(() => useProviderSignIn('aws'))
    expect(result.current.available).toBe(true)
    act(() => {
      result.current.signIn('eu-west-2')
      result.current.signIn('eu-west-2')
    })
    expect(result.current.starting).toBe(true)
    await waitFor(() => expect(result.current.starting).toBe(false))
    expect(ctx.oauth.start).toHaveBeenCalledTimes(1)
    expect(ctx.oauth.start).toHaveBeenCalledWith('aws', { name: 'AWS', region: 'eu-west-2' })
    expect(ctx.oauth.show).toHaveBeenCalledWith(SESSION)
  })

  it('signs an ended session in again in place', async () => {
    const ctx = contextWith([ENDED])
    const { result } = renderHook(() => useProviderSignIn('aws'))
    expect(result.current.view.kind).toBe('ended')
    act(() => result.current.signIn())
    await waitFor(() => expect(result.current.starting).toBe(false))
    expect(ctx.oauth.start).toHaveBeenCalledWith('aws', { name: 'AWS', connectionId: 'conn-aws' })
  })

  it('signs out at once, removing the connection once however often pressed', async () => {
    const ctx = contextWith([AWS])
    const { result } = renderHook(() => useProviderSignIn('aws'))
    expect(result.current.view.kind).toBe('signed-in')
    act(() => result.current.signOut())
    expect(result.current.view.kind).toBe('signed-out')
    act(() => result.current.signOut())
    await waitFor(() => expect(ctx.deleteConnection).toHaveBeenCalledTimes(1))
    expect(ctx.deleteConnection).toHaveBeenCalledWith('conn-aws')
  })

  it('brings the sign-in back with why when the sign-out is refused', async () => {
    const ctx = contextWith([AWS])
    ctx.deleteConnection.mockRejectedValueOnce(new Error('Backend down'))
    const { result } = renderHook(() => useProviderSignIn('aws'))
    act(() => result.current.signOut())
    expect(result.current.view.kind).toBe('signed-out')
    await waitFor(() => expect(result.current.view.kind).toBe('signed-in'))
    expect(result.current.error).toBe('Backend down')
  })
})
