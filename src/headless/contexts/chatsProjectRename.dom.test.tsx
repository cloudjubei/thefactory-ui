import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SyncKVStorage } from '../hooks/useStorageBackedState'
import { chatDraftStorageKey } from '../utils/chatDraft'
import { ChatsProvider, useChats } from './createChatsContext'

const llm = vi.hoisted(() => {
  const at = '2026-10-25T10:00:00.000Z'
  const active = {
    id: 'cfg-1',
    name: 'Claude Opus',
    provider: 'anthropic' as const,
    model: 'claude-opus-5-5',
    hasApiKey: true,
    createdAt: at,
    updatedAt: at,
  }
  return { isLoaded: true, configs: [active], activeChatConfig: active }
})

const wsHandlers = vi.hoisted(() => new Map<string, (data: unknown) => void>())
const renameListeners = vi.hoisted(
  () => new Set<(rename: { fromId: string; toId: string }) => void>(),
)

const api = vi.hoisted(() => ({
  abortChatCompletion: vi.fn(),
  abortCliAgentRun: vi.fn(),
  addChatMessages: vi.fn(),
  clearChat: vi.fn(),
  consolidateChat: vi.fn(),
  createTopicChat: vi.fn(),
  deleteChat: vi.fn(),
  deleteLastChatMessage: vi.fn(),
  getChat: vi.fn(),
  getChatSummary: vi.fn(),
  getChatsSettings: vi.fn(),
  hideChatFromList: vi.fn(),
  getCliAgentRun: vi.fn(),
  listChatSummaries: vi.fn(),
  restartChatWithCli: vi.fn(),
  sendChatWithCli: vi.fn(),
  sendCompletionWithTools: vi.fn(),
  setChatNotifyLevel: vi.fn(),
  showChatInList: vi.fn(),
  updateChat: vi.fn(),
}))

vi.mock('../api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api')>()
  return {
    ...actual,
    ...api,
    useApi: () => ({
      ws: {
        on: (event: string, handler: (data: unknown) => void) => {
          wsHandlers.set(event, handler)
          return () => wsHandlers.delete(event)
        },
        onReconnect: () => () => {},
      },
      wsState: 'open',
      uploadChatFile: vi.fn(),
    }),
    useAuth: () => ({ token: 'test' }),
  }
})

vi.mock('./LLMConfigsContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./LLMConfigsContext')>()
  return {
    ...actual,
    useLLMConfigs: () => llm as ReturnType<typeof actual.useLLMConfigs>,
  }
})

vi.mock('./StoriesContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./StoriesContext')>()
  return {
    ...actual,
    useStories: () =>
      ({
        getStory: () => undefined,
        getFeature: () => undefined,
      }) as unknown as ReturnType<typeof actual.useStories>,
  }
})

vi.mock('./ProjectsGroupsContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./ProjectsGroupsContext')>()
  return {
    ...actual,
    useProjectsGroups: () =>
      ({ getGroupById: () => undefined }) as unknown as ReturnType<typeof actual.useProjectsGroups>,
  }
})

vi.mock('./ProjectsContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./ProjectsContext')>()
  return {
    ...actual,
    useActiveProject: () =>
      ({ projectId: 'p1', project: { id: 'p1', title: 'P' } }) as ReturnType<
        typeof actual.useActiveProject
      >,
    useProjectsOptional: () =>
      ({
        subscribeProjectRenamed: (listener: (rename: { fromId: string; toId: string }) => void) => {
          renameListeners.add(listener)
          return () => renameListeners.delete(listener)
        },
      }) as unknown as ReturnType<typeof actual.useProjectsOptional>,
  }
})

const OLD = { type: 'PROJECT' as const, projectId: 'p1', storyId: 's1' }
const NEW = { ...OLD, projectId: 'p9' }
const OLD_KEY = '/projects/p1/stories/s1'
const NEW_KEY = '/projects/p9/stories/s1'

function memoryStorage(): SyncKVStorage & { values: Map<string, string> } {
  const values = new Map<string, string>()
  return {
    values,
    get: (key) => values.get(key) ?? null,
    set: (key, value) => void values.set(key, value),
    remove: (key) => void values.delete(key),
    keys: () => [...values.keys()],
  }
}

function renamed(rename: { fromId: string; toId: string }) {
  act(() => {
    for (const listener of renameListeners) listener(rename)
  })
}

describe('ChatsProvider on a project rename', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    wsHandlers.clear()
    renameListeners.clear()
    for (const fn of Object.values(api)) fn.mockReset()
    api.listChatSummaries.mockResolvedValue({ data: [] })
    api.getChatsSettings.mockResolvedValue({ data: {} })
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  async function mount(storage: SyncKVStorage) {
    const hook = renderHook(() => useChats(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ChatsProvider draftStorage={storage}>{children}</ChatsProvider>
      ),
    })
    await waitFor(() => expect(hook.result.current.isLoaded).toBe(true))
    return hook
  }

  it('stops moving drafts once unmounted', async () => {
    const storage = memoryStorage()
    const hook = await mount(storage)
    expect(renameListeners.size).toBe(1)
    hook.unmount()
    expect(renameListeners.size).toBe(0)
  })

  it('moves a draft still being typed to the new chat key and never writes it back', async () => {
    const storage = memoryStorage()
    const hook = await mount(storage)
    act(() => hook.result.current.setDraft(OLD, 'half a message'))
    renamed({ fromId: 'p1', toId: 'p9' })
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(hook.result.current.getDraftState(NEW).text).toBe('half a message')
    expect(JSON.parse(storage.values.get(chatDraftStorageKey(NEW_KEY))!).text).toBe(
      'half a message',
    )
    expect(storage.values.has(chatDraftStorageKey(OLD_KEY))).toBe(false)
  })

  it('leaves drafts alone on a rename of another project', async () => {
    const storage = memoryStorage()
    const hook = await mount(storage)
    act(() => hook.result.current.setDraft(OLD, 'kept'))
    renamed({ fromId: 'p2', toId: 'p9' })
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(hook.result.current.getDraftState(OLD).text).toBe('kept')
    expect(storage.values.has(chatDraftStorageKey(OLD_KEY))).toBe(true)
  })
})
