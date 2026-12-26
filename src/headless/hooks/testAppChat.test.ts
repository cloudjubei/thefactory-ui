import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  getProcessRun: vi.fn(),
  openProcessRunChat: vi.fn(),
  openProcessGroupRunChat: vi.fn(),
}))
vi.mock('../api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api')>()),
  ...api,
}))

import { openTestAppChat } from './testAppChat'

const CHAT = { type: 'PROJECT_TOPIC', projectId: 'web', topicId: 'process-run-top' }

beforeEach(() => {
  api.getProcessRun.mockReset()
  api.openProcessRunChat.mockReset().mockResolvedValue({ data: { context: CHAT } })
  api.openProcessGroupRunChat
    .mockReset()
    .mockResolvedValue({ data: { context: { type: 'GROUP_TOPIC', groupId: 'g' } } })
})

describe('openTestAppChat', () => {
  it('opens the chat of the run above a nested one', async () => {
    api.getProcessRun.mockImplementation(async ({ path }: { path: { runId: string } }) => ({
      data: path.runId === 'nested' ? { id: 'nested', parentRunId: 'top' } : { id: 'top' },
    }))
    expect(await openTestAppChat('nested', 'nested')).toEqual(CHAT)
    expect(api.openProcessRunChat).toHaveBeenCalledWith(
      expect.objectContaining({ path: { runId: 'top' } }),
    )
  })

  it('opens the group run’s chat for a leg of one', async () => {
    expect(await openTestAppChat('leg', 'group-run')).toMatchObject({ groupId: 'g' })
    expect(api.openProcessGroupRunChat).toHaveBeenCalledWith(
      expect.objectContaining({ path: { groupRunId: 'group-run' } }),
    )
    expect(api.openProcessRunChat).not.toHaveBeenCalled()
  })
})
