import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  visible: [] as unknown[],
  usedIn: undefined as unknown,
  start: vi.fn(),
}))

vi.mock('../contexts/ProviderConnectionsContext', () => ({
  useProviderConnections: () => ({ oauth: { setup: { slack: true } } }),
}))
vi.mock('./useConnectionsUsedIn', () => ({
  useConnectionsUsedIn: (usedIn: unknown) => {
    mocks.usedIn = usedIn
    return { connections: mocks.visible }
  },
}))
vi.mock('../api/ApiContext', () => ({ useApi: () => ({ apiBaseUrl: 'http://localhost:7001' }) }))
vi.mock('./useColleagueReviewSource', () => ({
  useColleagueReviewSource: () => ({
    source: { status: undefined, readError: undefined, pending: undefined, actionError: undefined },
    watch: vi.fn(),
    clear: vi.fn(),
    setSettings: vi.fn(),
  }),
}))
vi.mock('./useProviderOAuthFlow', () => ({
  useProviderOAuthFlow: () => ({ start: mocks.start, state: { step: 'idle', error: null } }),
}))
vi.mock('./useDurationTimer', () => ({ useDurationTimer: () => 0 }))
vi.mock('./useSlackThreadKnowledge', () => ({ useSlackThreadKnowledge: () => ({}) }))

import { useGroupSlackSettings } from './useGroupSlackSettings'

const SLACK = {
  id: 'slack-osc',
  name: 'Slack',
  provider: 'slack',
  hasToken: true,
  config: { teamName: 'OSC' },
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
}

beforeEach(() => {
  mocks.visible = []
  mocks.start.mockReset()
})
afterEach(cleanup)

describe('useGroupSlackSettings', () => {
  it('reads only the connections the group may use', () => {
    renderHook(() => useGroupSlackSettings('osc'))
    expect(mocks.usedIn).toEqual({ groupId: 'osc' })
  })

  it('is not connected while no Slack connection is used by the group', () => {
    const { result } = renderHook(() => useGroupSlackSettings('osc'))
    expect(result.current.view.connection).toEqual({ kind: 'not-connected', canSignIn: true })
  })

  it('shows the Slack connection the group may use', () => {
    mocks.visible = [SLACK]
    const { result } = renderHook(() => useGroupSlackSettings('osc'))
    expect(result.current.view.connection).toEqual({
      kind: 'connected',
      connectionId: 'slack-osc',
      workspace: 'OSC',
    })
  })

  it('starts a sign-in whose connection is used by the group', () => {
    const { result } = renderHook(() => useGroupSlackSettings('osc'))
    act(() => result.current.setClientId(' A1B2 '))
    act(() => result.current.startSignIn())
    expect(mocks.start).toHaveBeenCalledWith('slack', {
      name: 'Slack',
      clientId: 'A1B2',
      scope: { groupIds: ['osc'] },
    })
  })
})
