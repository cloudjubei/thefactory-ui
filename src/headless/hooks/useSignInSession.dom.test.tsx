import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SignInSessionState } from 'thefactory-tools/types'

const mocks = vi.hoisted(() => ({
  ws: { on: () => () => {}, onReconnect: () => () => {} },
  alternative: vi.fn(async () => {}),
  returnLink: vi.fn(async () => {}),
}))

vi.mock('../api/ApiContext', () => ({
  useApi: () => ({ ws: mocks.ws, wsState: 'open' }),
  useOptionalApi: () => undefined,
}))
vi.mock('../api/AuthContext', () => ({ useAuth: () => ({ token: 't' }) }))
vi.mock('../api/signInSessionsApi', () => ({
  SIGN_IN_SESSION_ROUTES: {
    list: async () => [],
    close: async () => {},
    answer: async () => {},
    alternative: mocks.alternative,
    returnLink: mocks.returnLink,
  },
}))

import { signInSessionsStoreFor, useSignInPageOpener, useSignInSession } from './useSignInSession'

const OAUTH: SignInSessionState = {
  id: 's1',
  kind: 'provider-connection',
  subject: 'jira',
  title: 'Sign in to Jira',
  status: 'open',
  surface: { kind: 'prompt', url: 'https://auth.example/authorize' },
  startedAt: '2026-12-01T10:00:00.000Z',
  expiresAt: '2026-12-01T10:15:00.000Z',
}

afterEach(cleanup)

describe('useSignInPageOpener and useSignInSession', () => {
  it('hands the app’s sign-ins the host’s opener while mounted, and opens and switches through it', async () => {
    const opener = { open: vi.fn(), returnLink: 'overseer://sign-in' }
    const mounted = renderHook(() => useSignInPageOpener(opener))
    const { result } = renderHook(() => useSignInSession())
    act(() => result.current.show(OAUTH))
    expect(opener.open).toHaveBeenCalledWith({ url: 'https://auth.example/authorize' })
    expect(mocks.returnLink).toHaveBeenCalledWith('s1', 'overseer://sign-in')
    act(() => result.current.openPage())
    expect(opener.open).toHaveBeenCalledTimes(2)
    await act(async () => result.current.alternative())
    expect(mocks.alternative).toHaveBeenCalledWith('s1')
    expect(result.current.view?.switching).toBe(false)
    mounted.unmount()
    act(() => result.current.openPage())
    expect(opener.open).toHaveBeenCalledTimes(2)
    await act(async () => signInSessionsStoreFor(mocks.ws as never).close())
  })
})
