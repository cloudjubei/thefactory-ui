import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatsProvider, useChats } from './createChatsContext'
import { useOpenChat } from '../hooks/useOpenChat'

const llm = vi.hoisted(() => {
  const at = '2026-11-28T10:00:00.000Z'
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

const socket = vi.hoisted(() => {
  const handlers = new Map<string, Set<(data: unknown) => void>>()
  const self = {
    handlers,
    on(event: string, fn: (data: unknown) => void) {
      if (!handlers.has(event)) handlers.set(event, new Set())
      handlers.get(event)!.add(fn)
      return () => handlers.get(event)?.delete(fn)
    },
    emit(event: string, data: unknown) {
      for (const fn of handlers.get(event) ?? []) fn(data)
    },
  }
  return {
    ...self,
    api: {
      ws: { on: self.on, onReconnect: () => () => {} },
      wsState: 'open',
      uploadChatFile: () => {},
    },
  }
})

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
    useApi: () => socket.api,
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
  }
})

const AT = '2026-11-28T10:00:00.000Z'
const LATER = '2026-11-28T10:00:01.000Z'
const CTX = { type: 'GROUP_STORY' as const, groupId: 'g1', groupStoryId: 'gs1' }
const EARLIER = { role: 'user', content: 'Earlier', startedAt: AT, completedAt: AT }

function stored(messages: unknown[], updatedAt = AT) {
  return { context: CTX, title: 'Group story', messages, createdAt: AT, updatedAt }
}

function summaryOf(messageCount: number, updatedAt: string) {
  return {
    context: CTX,
    title: 'Group story',
    messageCount,
    messageTimes: [],
    needsYouTimes: [],
    createdAt: AT,
    updatedAt,
  }
}

function wrapper({ children }: { children: ReactNode }) {
  return <ChatsProvider>{children}</ChatsProvider>
}

async function mount() {
  const hook = renderHook(() => ({ chats: useChats(), open: useOpenChat(CTX) }), { wrapper })
  await waitFor(() => expect(hook.result.current.chats.isLoaded).toBe(true))
  return hook
}

type Hook = Awaited<ReturnType<typeof mount>>

function shownContents(hook: Hook): string[] {
  return (hook.result.current.open.chat?.messages ?? []).map((m) => String(m.content))
}

function holdTurn(): () => void {
  let release!: () => void
  api.sendCompletionWithTools.mockReturnValueOnce(
    new Promise((resolve) => {
      release = () => resolve({ data: { resultType: 'success', results: [] } })
    }),
  )
  return release
}

async function settle() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0))
  })
}

async function until(check: () => boolean) {
  for (let i = 0; i < 100 && !check(); i++) await settle()
}

async function startSend(hook: Hook, text: string): Promise<{ flying: Promise<boolean> }> {
  let flying!: Promise<boolean>
  act(() => {
    flying = hook.result.current.chats.sendMessage(CTX, text)
  })
  await until(() => api.sendCompletionWithTools.mock.calls.length > 0)
  return { flying }
}

async function emitUpdated() {
  await act(async () => {
    socket.emit('chats:updated', { action: 'updated', context: CTX })
    await new Promise((r) => setTimeout(r, 0))
  })
}

describe('a sent message stays on screen until the stored chat holds it', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    for (const fn of Object.values(api)) fn.mockReset()
    socket.handlers.clear()
    api.listChatSummaries.mockResolvedValue({ data: [] })
    api.getChatsSettings.mockResolvedValue({ data: {} })
    api.getChat.mockResolvedValue({ data: stored([]) })
    api.addChatMessages.mockResolvedValue({ data: stored([]) })
    api.getChatSummary.mockResolvedValue({ data: summaryOf(0, LATER) })
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('in a chat its first message creates, through the update the creation sends', async () => {
    const release = holdTurn()
    const hook = await mount()
    const { flying } = await startSend(hook, 'Go through the design')
    await emitUpdated()
    await waitFor(() => expect(shownContents(hook)).toEqual(['Go through the design']))
    await act(async () => {
      release()
      await flying
    })
  })

  it('through a re-read made before the server stored it', async () => {
    api.listChatSummaries.mockResolvedValue({ data: [summaryOf(1, AT)] })
    api.getChat.mockResolvedValue({ data: stored([EARLIER]) })
    const release = holdTurn()
    const hook = await mount()
    await waitFor(() => expect(shownContents(hook)).toEqual(['Earlier']))
    const { flying } = await startSend(hook, 'Next')
    api.getChat.mockResolvedValue({ data: stored([EARLIER], LATER) })
    await emitUpdated()
    await waitFor(() => expect(api.getChat.mock.calls.length).toBeGreaterThan(1))
    expect(shownContents(hook)).toEqual(['Earlier', 'Next'])
    await act(async () => {
      release()
      await flying
    })
  })

  it('once, when the stored chat holds it too', async () => {
    const release = holdTurn()
    const hook = await mount()
    const { flying } = await startSend(hook, 'Once')
    const sent = (api.addChatMessages.mock.calls[0]![0] as { body: { messages: unknown[] } }).body
      .messages[0]
    api.getChat.mockResolvedValue({ data: stored([sent], LATER) })
    api.getChatSummary.mockResolvedValue({ data: summaryOf(1, LATER) })
    await emitUpdated()
    await waitFor(() => expect(shownContents(hook)).toEqual(['Once']))
    await act(async () => {
      release()
      await flying
    })
    expect(shownContents(hook)).toEqual(['Once'])
  })

  it('not after the turn, when the stored chat does not hold it', async () => {
    const hook = await mount()
    api.sendCompletionWithTools.mockResolvedValue({ data: { resultType: 'success', results: [] } })
    await act(async () => {
      await hook.result.current.chats.sendMessage(CTX, 'Refused')
    })
    expect(shownContents(hook)).toEqual([])
  })
})

describe('the open chat', () => {
  beforeEach(() => {
    for (const fn of Object.values(api)) fn.mockReset()
    socket.handlers.clear()
    api.getChatsSettings.mockResolvedValue({ data: {} })
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('reads its messages again when a list read leaves only its summary', async () => {
    api.listChatSummaries.mockResolvedValue({ data: [summaryOf(1, AT)] })
    api.getChat.mockResolvedValue({ data: stored([EARLIER]) })
    const hook = await mount()
    await waitFor(() => expect(shownContents(hook)).toEqual(['Earlier']))
    const reply = { role: 'assistant', content: 'Reply', startedAt: LATER, completedAt: LATER }
    api.listChatSummaries.mockResolvedValue({ data: [summaryOf(2, LATER)] })
    api.getChat.mockResolvedValue({ data: stored([EARLIER, reply], LATER) })
    await act(async () => {
      socket.emit('chats:updated', {})
      await new Promise((r) => setTimeout(r, 0))
    })
    await waitFor(() => expect(shownContents(hook)).toEqual(['Earlier', 'Reply']))
  })
})
