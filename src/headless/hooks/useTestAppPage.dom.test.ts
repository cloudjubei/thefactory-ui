import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  openTestAppPage: vi.fn(),
  readTestSession: vi.fn(),
  startTestSession: vi.fn(),
  stopTestSession: vi.fn(),
}))
vi.mock('../api/testSessionApi', () => api)
vi.mock('../api/AuthContext', () => ({ useAuthToken: () => 't' }))
const ws = vi.hoisted(() => {
  const handlers = new Map<string, (data: unknown) => void>()
  return {
    handlers,
    on: (event: string, handler: (data: unknown) => void) => {
      handlers.set(event, handler)
      return () => handlers.delete(event)
    },
    onReconnect: () => () => {},
  }
})
vi.mock('../api/ApiContext', () => ({ useApi: vi.fn(), useOptionalApi: () => ({ ws }) }))

import type { RemoteBrowserState } from '../utils/remoteBrowserTypes'
import type { RemoteBrowserStore } from '../utils/remoteBrowserStore'
import { getChatContextKey } from 'thefactory-tools/utils'
import { useTestAppPage, useTestAppShown } from './useTestAppPage'

const PAGE = { session: { sessionId: 'ui-1' }, context: {}, projectId: 'web' }
const VIEW = (status: string) => ({
  runId: 'r1',
  key: 'r1',
  offered: true,
  session: { status, url: 'u', parts: [{ url: 'u', project: 'web' }] },
})

function mount(runId: string | undefined = 'r1') {
  const showOpened = vi.fn()
  const store = { showOpened } as unknown as RemoteBrowserStore
  const onRefused = vi.fn()
  const hook = renderHook(
    ({ status, shownId }: { status: RemoteBrowserState['status']; shownId: string | null }) =>
      useTestAppPage({
        runId,
        browser: {
          state: {
            status,
            shownId,
            sessions: status === 'ended' ? [] : [{ sessionId: 'ui-1' }],
          } as unknown as RemoteBrowserState,
          store,
        },
        onRefused,
      }),
    { initialProps: { status: 'idle', shownId: null } },
  )
  return { ...hook, showOpened, onRefused }
}
const flush = () => act(async () => await new Promise((resolve) => setTimeout(resolve, 0)))

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset()
  api.readTestSession.mockResolvedValue(VIEW('running'))
  api.openTestAppPage.mockResolvedValue(PAGE)
})
afterEach(cleanup)

describe('useTestAppPage', () => {
  it('does nothing beside a chat that shows no test', async () => {
    const { result } = mount('')
    await flush()
    expect(result.current.cover).toBeUndefined()
    expect(api.openTestAppPage).not.toHaveBeenCalled()
  })

  it('opens the page, shows it, and lifts the cover on its first picture', async () => {
    const { result, rerender, showOpened } = mount()
    expect(result.current.cover).toEqual({ kind: 'opening' })
    await flush()
    expect(showOpened).toHaveBeenCalledWith(PAGE.session, 'web')
    expect(result.current.projectId).toBe('web')
    rerender({ status: 'live', shownId: 'other' })
    expect(result.current.cover).toEqual({ kind: 'opening' })
    rerender({ status: 'live', shownId: 'ui-1' })
    expect(result.current.cover).toBeUndefined()
  })

  it('says the test stopped once its page is gone', async () => {
    const { result, rerender } = mount()
    await flush()
    rerender({ status: 'live', shownId: 'ui-1' })
    act(() =>
      ws.handlers.get('process:test-session-update')?.({
        key: 'r1',
        session: VIEW('stopped').session,
      }),
    )
    expect(result.current.cover).toBeUndefined()
    rerender({ status: 'ended', shownId: 'ui-1' })
    expect(result.current.cover).toEqual({ kind: 'stopped', busy: false })
  })

  it('goes back once when the page does not open', async () => {
    api.openTestAppPage.mockRejectedValue(new Error('no'))
    const { onRefused, rerender } = mount()
    await flush()
    rerender({ status: 'idle', shownId: null })
    expect(onRefused).toHaveBeenCalledTimes(1)
  })
})

describe('useTestAppShown', () => {
  it('shows the app its agent opened, in that chat alone', () => {
    const chat = { type: 'PROJECT_TOPIC', projectId: 'web', topicId: 'process-run-r1' } as const
    const onShown = vi.fn()
    renderHook(() => useTestAppShown(chat, onShown))
    const tell = ws.handlers.get('process:test-session-page-shown')
    tell?.({ runId: 'r9', chatKey: '/projects/web/topics/other' })
    expect(onShown).not.toHaveBeenCalled()
    tell?.({ runId: 'r1', chatKey: getChatContextKey(chat) })
    expect(onShown).toHaveBeenCalledExactlyOnceWith('r1')
  })
})
