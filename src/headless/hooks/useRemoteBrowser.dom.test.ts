import { act, renderHook, waitFor } from '@testing-library/react'
import { getChatContextKey } from 'thefactory-tools/utils'
import { describe, expect, it, vi } from 'vitest'
import type { ChatContext } from '../api/generated'
import { REMOTE_BROWSER_EVENT } from '../utils/remoteBrowserConstants'
import type { RemoteBrowserApi, RemoteBrowserSocket } from '../utils/remoteBrowserTypes'
import { useRemoteBrowser } from './useRemoteBrowser'

const CONTEXT = { type: 'PROJECT', projectId: 'p1' } as ChatContext

function fakes() {
  const handlers = new Map<string, Set<(data: unknown) => void>>()
  const socket: RemoteBrowserSocket = {
    on: <T>(event: string, handler: (data: T) => void) => {
      const set = handlers.get(event) ?? new Set()
      set.add(handler as (data: unknown) => void)
      handlers.set(event, set)
      return () => set.delete(handler as (data: unknown) => void)
    },
    onReconnect: () => () => {},
    send: () => true,
  }
  const api = { list: vi.fn(async () => []) } as unknown as RemoteBrowserApi
  const emit = (event: string, data: unknown) => handlers.get(event)?.forEach((h) => h(data))
  return { socket, api, emit }
}

describe('useRemoteBrowser', () => {
  it('says what the chat’s agent is doing on its page, and nothing before it says', async () => {
    const { socket, api, emit } = fakes()
    const { result } = renderHook(() =>
      useRemoteBrowser({ projectId: 'p1', context: CONTEXT, visible: true, api, socket }),
    )
    await waitFor(() => expect(api.list).toHaveBeenCalled())
    expect(result.current.agentActivity).toBeUndefined()
    const activity = { sessionId: 'new', action: 'reading', phase: 'start' }
    act(() =>
      emit(REMOTE_BROWSER_EVENT.agentActivity, {
        projectId: 'p1',
        chatKey: getChatContextKey(CONTEXT),
        activity,
      }),
    )
    expect(result.current.agentActivity).toEqual(activity)
    expect(result.current.state.agentActivity).toEqual(activity)
  })
})
