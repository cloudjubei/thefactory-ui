import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChatRecordingRef } from 'thefactory-tools/types'
import { ChatsProvider, useChats } from './createChatsContext'
import { useChatComposer } from '../hooks/useChatComposer'
import { useOpenAssistantWith } from '../hooks/useOpenAssistantWith'
import type { ChatDraft } from '../utils/chatDraftTypes'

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
      ws: { on: () => () => {}, onReconnect: () => () => {} },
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
  }
})

const AT = '2026-10-25T10:00:00.000Z'
const CTX = { type: 'PROJECT' as const, projectId: 'p1' }

const REC: ChatRecordingRef = {
  clip: '.factory/attachments/c/recording.webm',
  bundle: '.factory/attachments/c/recording.webm.recording',
  streams: ['video', 'console', 'network'],
  ticked: ['video'],
}

function summary(cli: boolean) {
  return {
    context: CTX,
    title: 'Recordings',
    messages: [] as unknown[],
    messageCount: 0,
    messageTimes: [],
    needsYouTimes: [],
    createdAt: AT,
    updatedAt: AT,
    ...(cli ? { cliRunner: { tool: 'claude-code', model: 'opus' } } : {}),
  }
}

function wrapper({ children }: { children: ReactNode }) {
  return <ChatsProvider>{children}</ChatsProvider>
}

type Sent = { content?: string; recordings?: ChatRecordingRef[] }

function sentOf(transport: 'api' | 'cli'): Sent {
  const mock = transport === 'api' ? api.addChatMessages : api.sendChatWithCli
  const body = mock.mock.calls[0]?.[0] as
    | { body: { messages?: Sent[]; message?: Sent } }
    | undefined
  const message = transport === 'api' ? body?.body.messages?.[0] : body?.body.message
  if (!message) throw new Error(`${transport} send was not called`)
  return message
}

async function mount(cli: boolean) {
  api.listChatSummaries.mockResolvedValue({ data: [summary(cli)] })
  const hook = renderHook(() => ({ composer: useChatComposer(CTX), chats: useChats() }), {
    wrapper,
  })
  await waitFor(() => expect(hook.result.current.chats.isLoaded).toBe(true))
  if (cli) {
    await waitFor(() => expect(hook.result.current.chats.getChat(CTX)?.cliRunner).toBeTruthy())
  }
  return hook
}

type ComposerHook = Awaited<ReturnType<typeof mount>>

async function send(hook: ComposerHook, text: string, recordings: ChatRecordingRef[]) {
  await act(async () => {
    hook.result.current.composer.setRecordings(recordings)
    await hook.result.current.composer.send(text)
  })
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  for (const fn of Object.values(api)) fn.mockReset()
  api.listChatSummaries.mockResolvedValue({ data: [] })
  api.getChatsSettings.mockResolvedValue({ data: {} })
  api.getChat.mockResolvedValue({
    data: { context: CTX, messages: [], createdAt: AT, updatedAt: AT },
  })
  api.addChatMessages.mockResolvedValue({ data: { context: CTX, messages: [] } })
  api.sendCompletionWithTools.mockResolvedValue({ data: { resultType: 'success', results: [] } })
  api.sendChatWithCli.mockResolvedValue({ data: {} })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe.each(['api', 'cli'] as const)('the shared send carries recordings (%s)', (transport) => {
  const failing = () =>
    (transport === 'api' ? api.addChatMessages : api.sendChatWithCli).mockRejectedValueOnce(
      new Error('offline'),
    )

  it('sends text and the draft’s recordings on the user message', async () => {
    const hook = await mount(transport === 'cli')
    await send(hook, 'It broke here.', [REC])
    expect(sentOf(transport)).toMatchObject({ content: 'It broke here.', recordings: [REC] })
    expect(hook.result.current.composer.recordings).toEqual([])
  })

  it('sends a recording with no text', async () => {
    const hook = await mount(transport === 'cli')
    await send(hook, '', [REC])
    expect(sentOf(transport)).toMatchObject({ content: '', recordings: [REC] })
  })

  it('puts the recordings back when the send fails', async () => {
    failing()
    const hook = await mount(transport === 'cli')
    await send(hook, 'It broke here.', [REC])
    expect(hook.result.current.composer.recordings).toEqual([REC])
    expect(hook.result.current.composer.text).toBe('It broke here.')
  })

  it('sends no recordings field when there are none', async () => {
    const hook = await mount(transport === 'cli')
    await send(hook, 'Just text', [])
    expect(sentOf(transport)).not.toHaveProperty('recordings')
  })
})

describe('useOpenAssistantWith', () => {
  it('seeds a new Assistant chat’s draft before it navigates there', async () => {
    const seen: { context: unknown; draft: ChatDraft }[] = []
    const hook = renderHook(
      () => {
        const chats = useChats()
        const open = useOpenAssistantWith((context) =>
          seen.push({ context, draft: chats.getDraftState(context) }),
        )
        return { open, chats }
      },
      { wrapper },
    )
    await waitFor(() => expect(hook.result.current.chats.isLoaded).toBe(true))
    let opened: unknown
    act(() => {
      opened = hook.result.current.open({ text: 'It broke', recordings: [REC] })
    })
    expect(opened).toMatchObject({ type: 'GENERAL' })
    expect(seen).toHaveLength(1)
    expect(seen[0].context).toBe(opened)
    expect(seen[0].draft).toMatchObject({ text: 'It broke', recordings: [REC] })
  })

  it('seeds the chat the recordings were kept in when given', async () => {
    const kept = { type: 'GENERAL' as const, timestamp: '2026-12-09T10:00:00.000Z' }
    const navigate = vi.fn()
    const hook = renderHook(() => ({ open: useOpenAssistantWith(navigate), chats: useChats() }), {
      wrapper,
    })
    await waitFor(() => expect(hook.result.current.chats.isLoaded).toBe(true))
    act(() => {
      hook.result.current.open({ files: ['.factory/attachments/c/shot.png'] }, kept)
    })
    expect(navigate).toHaveBeenCalledWith(kept)
    expect(hook.result.current.chats.getDraftState(kept).attachments).toEqual([
      '.factory/attachments/c/shot.png',
    ])
  })
})
