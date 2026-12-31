import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ getProcess: vi.fn(), makeAppWork: vi.fn(), startWork: vi.fn() }))
vi.mock('../api', () => ({ getProcess: api.getProcess }))
vi.mock('../api/appWorkStart', () => ({ makeAppWork: api.makeAppWork }))
vi.mock('./useWorkLaunch', () => ({ startStoryWorkRequest: api.startWork }))
vi.mock('./useCrossProjectRequests', () => ({
  startRequestAgain: vi.fn(),
  startRequestWork: vi.fn(),
}))

import { useAppWorkStart } from './useAppWorkStart'

const CHAT_AGENT = { runner: 'cli', cliTool: 'a-cli', cliModel: 'small' }
const work = (processId?: string) => ({
  type: 'overseer:work.start',
  requestId: 'r1',
  payload: { title: 'Sum it up', description: 'All of it.', ...(processId ? { processId } : {}) },
})

function asked(processId?: string) {
  const hook = renderHook(() => useAppWorkStart('p', 'm', CHAT_AGENT))
  let reply!: Promise<unknown>
  act(() => {
    reply = hook.result.current.handleBridgeMessage(work(processId) as never)!
  })
  return { hook, reply }
}

beforeEach(() => {
  vi.resetAllMocks()
  api.getProcess.mockResolvedValue({ data: { name: 'Sum up', oneShot: true } })
  api.makeAppWork.mockResolvedValue({ storyId: 's1', featureIds: ['f1'] })
  api.startWork.mockResolvedValue({ mode: 'process', processRunId: 'run1' })
})

describe('useAppWorkStart: a one-shot process', () => {
  it('shows nothing until the process is read, then that it is one-shot', async () => {
    const { hook } = asked('sum-up')
    expect(hook.result.current.ask).toMatchObject({ checking: true })
    await waitFor(() =>
      expect(hook.result.current.ask).toMatchObject({ oneShot: { name: 'Sum up' } }),
    )
    expect(hook.result.current.ask).not.toHaveProperty('checking')
    expect(api.makeAppWork).not.toHaveBeenCalled()
  })

  it('makes the story and launches it at once, the pick over the chat’s agent', async () => {
    const { hook, reply } = asked('sum-up')
    await waitFor(() => expect(hook.result.current.ask?.oneShot).toBeDefined())
    act(() => hook.result.current.startOneShot({ cliModel: 'large' }))
    await expect(reply).resolves.toEqual({ status: 'started', storyId: 's1', runId: 'run1' })
    expect(api.startWork).toHaveBeenCalledWith({
      projectId: 'p',
      storyId: 's1',
      featureIds: ['f1'],
      choice: {
        mode: 'process',
        decision: { ...CHAT_AGENT, cliModel: 'large', mode: 'process', processId: 'sum-up' },
      },
    })
  })

  it('keeps the window open with why when the start fails', async () => {
    api.startWork.mockRejectedValue(new Error('No sign-in for a-cli.'))
    const { hook } = asked('sum-up')
    await waitFor(() => expect(hook.result.current.ask?.oneShot).toBeDefined())
    act(() => hook.result.current.startOneShot({}))
    await waitFor(() =>
      expect(hook.result.current.ask).toMatchObject({
        error: 'No sign-in for a-cli.',
        busy: false,
      }),
    )
  })

  it('makes nothing when the person says not now', async () => {
    const { hook, reply } = asked('sum-up')
    await waitFor(() => expect(hook.result.current.ask?.oneShot).toBeDefined())
    act(() => hook.result.current.cancel())
    await expect(reply).resolves.toMatchObject({ status: 'declined' })
    expect(api.makeAppWork).not.toHaveBeenCalled()
  })
})

describe('useAppWorkStart: any other work', () => {
  it('is confirmed as before when its process is not one-shot, or cannot be read', async () => {
    api.getProcess.mockResolvedValueOnce({ data: { name: 'Build' } })
    const built = asked('build').hook
    await waitFor(() => expect(built.result.current.ask).not.toHaveProperty('checking'))
    expect(built.result.current.ask).not.toHaveProperty('oneShot')

    api.getProcess.mockRejectedValueOnce(new Error('gone'))
    const unread = asked('gone').hook
    await waitFor(() => expect(unread.result.current.ask).not.toHaveProperty('checking'))
    expect(unread.result.current.ask).not.toHaveProperty('oneShot')
  })

  it('reads no process for work that names none', () => {
    const { hook } = asked()
    expect(hook.result.current.ask).not.toHaveProperty('checking')
    expect(api.getProcess).not.toHaveBeenCalled()
  })
})
