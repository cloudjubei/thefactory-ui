import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ChatsProvider, useChats } from './createChatsContext'

const api = vi.hoisted(() => ({
  abortChatCompletion: vi.fn(),
  abortCliAgentRun: vi.fn(),
  getChat: vi.fn(),
  getChatsSettings: vi.fn(),
  listChatSummaries: vi.fn(),
  sendChatWithCli: vi.fn(),
}))
const socket = vi.hoisted(() => {
  const handlers = new Map<string, (data: unknown) => void>()
  const on = (event: string, handler: (data: unknown) => void) => {
    handlers.set(event, handler)
    return () => handlers.delete(event)
  }
  return { handlers, on, onReconnect: () => () => {} }
})

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  ...api,
  useApi: () => ({
    ws: socket,
    wsState: 'open',
    uploadChatFile: vi.fn(),
  }),
  useAuth: () => ({ token: 'test' }),
}))
vi.mock('./LLMConfigsContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./LLMConfigsContext')>()),
  useLLMConfigs: () => ({ isLoaded: true, configs: [], activeChatConfig: undefined }),
}))
vi.mock('./StoriesContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./StoriesContext')>()),
  useStories: () => ({ getStory: () => undefined, getFeature: () => undefined }),
}))
vi.mock('./ProjectsGroupsContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./ProjectsGroupsContext')>()),
  useProjectsGroups: () => ({ getGroupById: () => undefined }),
}))
vi.mock('./ProjectsContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./ProjectsContext')>()),
  useActiveProject: () => ({ projectId: 'p1', project: { id: 'p1', title: 'P' } }),
  useProjectsOptional: () => undefined,
}))

const CHAT = { type: 'AGENT_RUN_TASK' as const, projectId: 'p1', agentRunId: 'agent-1' }
const AT = '2026-12-25T10:00:00.000Z'
const REASON = 'This round belongs to a loop. Use the Loop tab.'
const refusedWith = (status: number, error: string) => ({
  isAxiosError: true,
  message: `Request failed with status code ${status}`,
  response: { status, data: { error } },
})

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset()
  socket.handlers.clear()
  api.listChatSummaries.mockResolvedValue({ data: [] })
  api.getChatsSettings.mockResolvedValue({ data: {} })
  api.abortCliAgentRun.mockResolvedValue({ data: { ok: true } })
})
afterEach(cleanup)

async function opened() {
  const hook = renderHook(() => useChats(), {
    wrapper: ({ children }: { children: ReactNode }) => <ChatsProvider>{children}</ChatsProvider>,
  })
  await waitFor(() => expect(hook.result.current.isLoaded).toBe(true))
  return hook
}

async function stopped(refusal: unknown) {
  api.abortChatCompletion.mockRejectedValue(refusal)
  const hook = await opened()
  await act(() => hook.result.current.abortChat(CHAT, 'cli-1'))
  return hook.result.current.getChatLiveState(CHAT)
}

it('says why a chat could not be stopped, and stops nothing of it then', async () => {
  expect((await stopped(refusedWith(409, REASON))).sendError?.message).toBe(REASON)
  expect(api.abortCliAgentRun).not.toHaveBeenCalled()
})

it('stops the run of a chat with no answer on its way, without a word', async () => {
  expect((await stopped(refusedWith(404, 'No in-flight completion'))).sendError).toBeNull()
  expect(api.abortCliAgentRun).toHaveBeenCalledOnce()
})

it.each([
  ['is told as ended by another when its Stop was refused', 409, 'The loop was stopped.'],
  ['ends without a word when the person stopped it', 404, undefined],
])('an agent that ends as aborted %s', async (_what, status, told) => {
  const cliRunner = { tool: 'claude-code' as const, authCacheIds: [] }
  const chat = {
    context: CHAT,
    title: 'Agent',
    messages: [],
    cliRunner,
    createdAt: AT,
    updatedAt: AT,
  }
  api.listChatSummaries.mockResolvedValue({ data: [chat] })
  api.getChat.mockResolvedValue({ data: chat })
  api.sendChatWithCli.mockResolvedValue({ data: { runId: 'cli-1' } })
  api.abortChatCompletion.mockRejectedValue(refusedWith(status, REASON))
  const hook = await opened()
  await act(() => hook.result.current.sendMessage(CHAT, 'Go on'))
  expect(hook.result.current.getChatLiveState(CHAT)).toMatchObject({
    isSending: true,
    cliRunId: 'cli-1',
  })

  await act(() => hook.result.current.abortChat(CHAT))
  const result = { status: 'aborted', abortReason: 'The loop was stopped.' }
  act(() =>
    socket.handlers.get('cli:run-update')!({ runId: 'cli-1', type: 'finished', event: { result } }),
  )

  const { isSending, sendError } = hook.result.current.getChatLiveState(CHAT)
  expect({ isSending, told: sendError?.message }).toEqual({ isSending: false, told })
})
