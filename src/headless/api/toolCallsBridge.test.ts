import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./generated', () => ({
  listToolCallSlips: vi.fn(),
  getToolCallSlipStats: vi.fn(),
  listToolMisses: vi.fn(),
  getToolMissStats: vi.fn(),
}))

import {
  getToolCallSlipStats,
  getToolMissStats,
  listToolCallSlips,
  listToolMisses,
} from './generated'
import { dispatchToolCallsBridge, toolCallSlipQueryOf, toolMissQueryOf } from './toolCallsBridge'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asMock = (fn: unknown) => fn as any

beforeEach(() => {
  vi.resetAllMocks()
})

describe('dispatchToolCallsBridge', () => {
  it('lists the slips the app asked for', async () => {
    asMock(listToolCallSlips).mockResolvedValue({ data: [{ toolName: 'askKnowledge' }] })
    expect(
      await dispatchToolCallsBridge({
        type: 'overseer:toolCalls.slips',
        id: 'a',
        payload: { sinceDays: 30, toolName: 'askKnowledge', limit: 50 },
      }),
    ).toEqual([{ toolName: 'askKnowledge' }])
    expect(listToolCallSlips).toHaveBeenCalledWith({
      query: { sinceDays: 30, toolName: 'askKnowledge', limit: 50 },
      throwOnError: true,
    })
  })

  it('counts them per tool', async () => {
    asMock(getToolCallSlipStats).mockResolvedValue({ data: { total: 3 } })
    expect(
      await dispatchToolCallsBridge({
        type: 'overseer:toolCalls.stats',
        payload: { kind: 'failed' },
      }),
    ).toEqual({ total: 3 })
    expect(getToolCallSlipStats).toHaveBeenCalledWith({
      query: { kind: 'failed' },
      throwOnError: true,
    })
  })

  it("lifts the backend's message when the read fails", async () => {
    asMock(getToolCallSlipStats).mockRejectedValue(
      Object.assign(new Error('x'), {
        isAxiosError: true,
        response: { status: 500, data: { error: 'store unreadable' } },
      }),
    )
    await expect(dispatchToolCallsBridge({ type: 'overseer:toolCalls.stats' })).rejects.toThrow(
      'store unreadable',
    )
  })

  it('lists the misses the app asked for', async () => {
    asMock(listToolMisses).mockResolvedValue({ data: [{ toolName: 'listDesign' }] })
    expect(
      await dispatchToolCallsBridge({
        type: 'overseer:toolCalls.misses',
        payload: { sinceDays: 30, via: 'useTool', chatKind: 'run-chat', limit: 20 },
      }),
    ).toEqual([{ toolName: 'listDesign' }])
    expect(listToolMisses).toHaveBeenCalledWith({
      query: { sinceDays: 30, via: 'useTool', chatKind: 'run-chat', limit: 20 },
      throwOnError: true,
    })
    expect(listToolCallSlips).not.toHaveBeenCalled()
  })

  it('counts the misses per tool', async () => {
    asMock(getToolMissStats).mockResolvedValue({ data: { total: 4 } })
    expect(
      await dispatchToolCallsBridge({
        type: 'overseer:toolCalls.missStats',
        payload: { toolName: 'mergeBranch' },
      }),
    ).toEqual({ total: 4 })
    expect(getToolMissStats).toHaveBeenCalledWith({
      query: { toolName: 'mergeBranch' },
      throwOnError: true,
    })
  })

  it("lifts the backend's message when a miss read fails", async () => {
    asMock(listToolMisses).mockRejectedValue(
      Object.assign(new Error('x'), {
        isAxiosError: true,
        response: { status: 500, data: { error: 'misses unreadable' } },
      }),
    )
    await expect(dispatchToolCallsBridge({ type: 'overseer:toolCalls.misses' })).rejects.toThrow(
      'misses unreadable',
    )
  })

  it('passes other messages through', async () => {
    expect(await dispatchToolCallsBridge({ type: 'overseer:user.current' })).toBeUndefined()
    expect(listToolCallSlips).not.toHaveBeenCalled()
  })
})

describe('toolCallSlipQueryOf', () => {
  it('keeps each field only when it is of its own kind', () => {
    expect(
      toolCallSlipQueryOf({
        sinceDays: '7',
        toolName: '',
        kind: 'wrong',
        agent: 'codex',
        limit: 2.5,
        extra: true,
      }),
    ).toEqual({ agent: 'codex' })
  })

  it('reads no payload as no filter', () => {
    expect(toolCallSlipQueryOf(undefined)).toEqual({})
  })
})

describe('toolMissQueryOf', () => {
  it('keeps each field only when it is of its own kind', () => {
    expect(
      toolMissQueryOf({
        sinceDays: '7',
        toolName: '',
        via: 'wrong',
        chatKind: 'group-chat',
        limit: 0,
        kind: 'failed',
      }),
    ).toEqual({ chatKind: 'group-chat' })
  })

  it('keeps every field of its own kind', () => {
    expect(
      toolMissQueryOf({ sinceDays: 1, toolName: 'listStories', via: 'findTools', limit: 5 }),
    ).toEqual({ sinceDays: 1, toolName: 'listStories', via: 'findTools', limit: 5 })
  })

  it('reads no payload as no filter', () => {
    expect(toolMissQueryOf(null)).toEqual({})
  })
})
