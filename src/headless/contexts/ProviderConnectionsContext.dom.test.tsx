import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createProviderConnection,
  listProviderConnections,
  startProviderOAuth,
  updateProviderConnection,
} from '../api/generated'
import { connectionScopeOf } from '../utils/providerConnectionScope'
import { ProviderConnectionsProvider, useProviderConnections } from './ProviderConnectionsContext'

vi.mock('../api', () => {
  const ws = { on: () => () => {}, onReconnect: () => () => {} }
  return { useApi: () => ({ ws }) }
})
vi.mock('../api/AuthContext', () => ({ useAuth: () => ({ token: 'test' }) }))
vi.mock('../api/connectorSyncApi', () => ({
  listConnectionNewItems: vi.fn(async () => []),
  markConnectionItemsSeen: vi.fn(),
}))
vi.mock('../hooks/useSignInSession', () => ({
  signInSessionsStoreFor: () => ({ show: vi.fn(), reserve: vi.fn(), onEnded: vi.fn() }),
}))
vi.mock('../api/generated', () => ({
  createProviderConnection: vi.fn(),
  deleteProviderConnection: vi.fn(),
  importConnectionItem: vi.fn(),
  listConnectionAssignedItems: vi.fn(),
  listConnectionStatuses: vi.fn(),
  listProviderConnections: vi.fn(),
  readProviderOAuthSetup: vi.fn(async () => ({ data: {} })),
  readProviderSignIn: vi.fn(),
  startProviderOAuth: vi.fn(),
  updateProviderConnection: vi.fn(),
}))

const list = vi.mocked(listProviderConnections)
const update = vi.mocked(updateProviderConnection)
const create = vi.mocked(createProviderConnection)
const start = vi.mocked(startProviderOAuth)

const AZURE = {
  id: 'azure',
  name: 'Covision boards',
  provider: 'azure-devops',
  hasToken: true,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  scope: { groupIds: ['covision'] },
}

function deferred() {
  let reject!: (reason: Error) => void
  let resolve!: (value: unknown) => void
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

const scopeOfFirst = (connections: { id: string }[]) =>
  connections[0] ? connectionScopeOf(connections[0]) : undefined

const wrapper = ({ children }: { children: ReactNode }) => (
  <ProviderConnectionsProvider>{children}</ProviderConnectionsProvider>
)

async function loaded() {
  const hook = renderHook(() => useProviderConnections(), { wrapper })
  await waitFor(() => expect(hook.result.current.isLoaded).toBe(true))
  return hook
}

beforeEach(() => {
  vi.clearAllMocks()
  list.mockResolvedValue({ data: [AZURE] } as never)
})
afterEach(cleanup)

describe('setConnectionScope', () => {
  it('shows the new Used by before the backend answers', async () => {
    const answer = deferred()
    update.mockReturnValue(answer.promise as never)
    const { result } = await loaded()
    let saving!: Promise<void>
    act(() => {
      saving = result.current.setConnectionScope('azure', null)
    })
    expect(result.current.connections[0]).not.toHaveProperty('scope')
    expect(update).toHaveBeenCalledWith({
      path: { id: 'azure' },
      body: { scope: null },
      throwOnError: true,
    })
    await act(async () => {
      answer.resolve({ data: AZURE })
      await saving
    })
  })

  it('puts the Used by back and throws when the backend refuses it', async () => {
    update.mockRejectedValue(new Error('Invalid connection scope'))
    const { result } = await loaded()
    let thrown: unknown
    await act(async () => {
      await result.current
        .setConnectionScope('azure', { projectIds: ['android'] })
        .catch((err: unknown) => {
          thrown = err
        })
    })
    expect(thrown).toEqual(new Error('Invalid connection scope'))
    expect(scopeOfFirst(result.current.connections)).toEqual({ groupIds: ['covision'] })
  })

  it('reads the list again once saved', async () => {
    update.mockResolvedValue({ data: AZURE } as never)
    const { result } = await loaded()
    list.mockResolvedValue({ data: [{ ...AZURE, scope: { groupIds: ['osc'] } }] } as never)
    await act(async () => {
      await result.current.setConnectionScope('azure', { groupIds: ['osc'] })
    })
    await waitFor(() =>
      expect(scopeOfFirst(result.current.connections)).toEqual({ groupIds: ['osc'] }),
    )
  })

  it('does nothing for a connection it does not hold', async () => {
    const { result } = await loaded()
    await act(async () => {
      await result.current.setConnectionScope('gone', null)
    })
    expect(update).not.toHaveBeenCalled()
  })
})

describe('createConnection', () => {
  it('sends the scope a new connection starts with', async () => {
    create.mockResolvedValue({ data: AZURE } as never)
    const { result } = await loaded()
    await act(async () => {
      await result.current.createConnection({
        name: 'Covision boards',
        provider: 'azure-devops',
        token: 't',
        scope: { groupIds: ['covision'] },
      })
    })
    expect(create).toHaveBeenCalledWith({
      body: {
        name: 'Covision boards',
        provider: 'azure-devops',
        token: 't',
        scope: { groupIds: ['covision'] },
      },
      throwOnError: true,
    })
  })
})

describe('oauth.start', () => {
  it('passes the scope of a new sign-in through', async () => {
    start.mockResolvedValue({ data: { signInId: 's1', session: {} } } as never)
    const { result } = await loaded()
    await act(async () => {
      await result.current.oauth.start('slack', { name: 'Slack', scope: { groupIds: ['osc'] } })
    })
    expect(start).toHaveBeenCalledWith({
      path: { provider: 'slack' },
      body: { name: 'Slack', scope: { groupIds: ['osc'] } },
      throwOnError: true,
    })
  })
})
