import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ChatsProvider, useChats } from './createChatsContext'

const api = vi.hoisted(() => ({
  abortChatCompletion: vi.fn(),
  abortCliAgentRun: vi.fn(),
  getChatsSettings: vi.fn(),
  listChatSummaries: vi.fn(),
}))

vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  ...api,
  useApi: () => ({
    ws: { on: () => () => {}, onReconnect: () => () => {} },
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
const REASON = 'This round belongs to a loop. Use the Loop tab.'
const refusedWith = (status: number, error: string) => ({
  isAxiosError: true,
  message: `Request failed with status code ${status}`,
  response: { status, data: { error } },
})

beforeEach(() => {
  for (const fn of Object.values(api)) fn.mockReset()
  api.listChatSummaries.mockResolvedValue({ data: [] })
  api.getChatsSettings.mockResolvedValue({ data: {} })
  api.abortCliAgentRun.mockResolvedValue({ data: { ok: true } })
})
afterEach(cleanup)

async function stopped(refusal: unknown) {
  api.abortChatCompletion.mockRejectedValue(refusal)
  const hook = renderHook(() => useChats(), {
    wrapper: ({ children }: { children: ReactNode }) => <ChatsProvider>{children}</ChatsProvider>,
  })
  await waitFor(() => expect(hook.result.current.isLoaded).toBe(true))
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
