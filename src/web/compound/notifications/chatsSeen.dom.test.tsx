import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { localStorageAdapter } from '../storage/localStorageAdapter'
import { moveProjectRenameStorage } from '../../../headless/utils/projectRenameKeysUtils'
import { CHATS_SEEN_STORAGE_KEY } from '../../../headless/utils/projectStorageKeysConstants'

type ChatsSeenModule = typeof import('./chatsSeen')

async function freshModule(): Promise<ChatsSeenModule> {
  vi.resetModules()
  return import('./chatsSeen')
}

describe('chatsSeen', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('reads the stored map, and an empty one for anything unreadable', async () => {
    const { readChatsSeen } = await freshModule()
    expect(readChatsSeen()).toEqual({})
    window.localStorage.setItem(CHATS_SEEN_STORAGE_KEY, '{"/projects/a":"2026-01-01"}')
    expect(readChatsSeen()).toEqual({ '/projects/a': '2026-01-01' })
    for (const raw of ['{nope', '[]', 'null']) {
      window.localStorage.setItem(CHATS_SEEN_STORAGE_KEY, raw)
      expect(readChatsSeen()).toEqual({})
    }
  })

  it('shows its own writes at once', async () => {
    const { useChatsSeen, writeChatsSeen } = await freshModule()
    const hook = renderHook(() => useChatsSeen())
    await act(async () => writeChatsSeen({ '/projects/a': '2026-01-01' }))
    expect(hook.result.current).toEqual({ '/projects/a': '2026-01-01' })
    expect(JSON.parse(window.localStorage.getItem(CHATS_SEEN_STORAGE_KEY)!)).toEqual({
      '/projects/a': '2026-01-01',
    })
  })

  it('keeps a write in memory when storage refuses it', async () => {
    const { useChatsSeen, writeChatsSeen } = await freshModule()
    const hook = renderHook(() => useChatsSeen())
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    await act(async () => writeChatsSeen({ '/projects/a': '2026-01-01' }))
    hook.rerender()
    expect(hook.result.current).toEqual({ '/projects/a': '2026-01-01' })
  })

  it('in the same tab, shows a project rename moved in storage on the next render', async () => {
    window.localStorage.setItem(
      CHATS_SEEN_STORAGE_KEY,
      JSON.stringify({ '/projects/old-app/topics/t1': '2026-01-02', '/groups/g1': '2026-01-03' }),
    )
    const { useChatsSeen } = await freshModule()
    const hook = renderHook(() => useChatsSeen())
    expect(hook.result.current).toHaveProperty(['/projects/old-app/topics/t1'])
    moveProjectRenameStorage(localStorageAdapter, { fromId: 'old-app', toId: 'new-app' })
    hook.rerender()
    expect(hook.result.current).toEqual({
      '/projects/new-app/topics/t1': '2026-01-02',
      '/groups/g1': '2026-01-03',
    })
  })

  it('returns the same map while storage is unchanged', async () => {
    window.localStorage.setItem(CHATS_SEEN_STORAGE_KEY, '{"/projects/a":"2026-01-01"}')
    const { useChatsSeen } = await freshModule()
    const hook = renderHook(() => useChatsSeen())
    const first = hook.result.current
    hook.rerender()
    expect(hook.result.current).toBe(first)
  })

  it('picks up a write from another tab', async () => {
    const { useChatsSeen } = await freshModule()
    const hook = renderHook(() => useChatsSeen())
    window.localStorage.setItem(CHATS_SEEN_STORAGE_KEY, '{"/projects/b":"2026-01-05"}')
    await act(async () => {
      window.dispatchEvent(new StorageEvent('storage', { key: CHATS_SEEN_STORAGE_KEY }))
    })
    expect(hook.result.current).toEqual({ '/projects/b': '2026-01-05' })
  })
})
