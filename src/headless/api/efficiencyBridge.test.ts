import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./generated', () => ({
  getEfficiencyStats: vi.fn(),
  listEfficiencyFindings: vi.fn(),
  getEfficiencyTurns: vi.fn(),
}))

import { getEfficiencyStats, getEfficiencyTurns, listEfficiencyFindings } from './generated'
import { dispatchEfficiencyBridge, efficiencyQueryOf } from './efficiencyBridge'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asMock = (fn: unknown) => fn as any

const axiosError = (error: string) =>
  Object.assign(new Error('x'), { isAxiosError: true, response: { status: 500, data: { error } } })

beforeEach(() => {
  vi.resetAllMocks()
})

describe('dispatchEfficiencyBridge', () => {
  it('totals the waste the app asked for, without a page size', async () => {
    asMock(getEfficiencyStats).mockResolvedValue({ data: { runs: 3 } })
    expect(
      await dispatchEfficiencyBridge({
        type: 'overseer:efficiency.stats',
        id: 'a',
        payload: { sinceDays: 14, model: 'anthropic:claude-opus-5-5', limit: 20 },
      }),
    ).toEqual({ runs: 3 })
    expect(getEfficiencyStats).toHaveBeenCalledWith({
      query: { sinceDays: 14, model: 'anthropic:claude-opus-5-5' },
      throwOnError: true,
    })
  })

  it('lists the findings behind it', async () => {
    asMock(listEfficiencyFindings).mockResolvedValue({ data: [{ kind: 'idle-cache-miss' }] })
    expect(
      await dispatchEfficiencyBridge({
        type: 'efficiency.findings',
        payload: { kind: 'idle-cache-miss', role: 'judge', limit: 20 },
      }),
    ).toEqual([{ kind: 'idle-cache-miss' }])
    expect(listEfficiencyFindings).toHaveBeenCalledWith({
      query: { kind: 'idle-cache-miss', role: 'judge', limit: 20 },
      throwOnError: true,
    })
  })

  it('lays out one run by its chat, and needs the chat', async () => {
    asMock(getEfficiencyTurns).mockResolvedValue({ data: [{ turnIndex: 0 }] })
    expect(
      await dispatchEfficiencyBridge({
        type: 'overseer:efficiency.turns',
        payload: { chatContextId: '/projects/p/agents/a' },
      }),
    ).toEqual([{ turnIndex: 0 }])
    expect(getEfficiencyTurns).toHaveBeenCalledWith({
      query: { chatContextId: '/projects/p/agents/a' },
      throwOnError: true,
    })
    await expect(
      dispatchEfficiencyBridge({ type: 'overseer:efficiency.turns', payload: {} }),
    ).rejects.toThrow('chatContextId')
    expect(getEfficiencyTurns).toHaveBeenCalledTimes(1)
  })

  it("lifts the backend's message when a read fails", async () => {
    asMock(getEfficiencyStats).mockRejectedValue(axiosError('records unreadable'))
    await expect(
      dispatchEfficiencyBridge({ type: 'overseer:efficiency.stats', payload: {} }),
    ).rejects.toThrow('records unreadable')
    asMock(listEfficiencyFindings).mockRejectedValue(axiosError('list unreadable'))
    await expect(
      dispatchEfficiencyBridge({ type: 'overseer:efficiency.findings', payload: {} }),
    ).rejects.toThrow('list unreadable')
    asMock(getEfficiencyTurns).mockRejectedValue(axiosError('No agent-run transcript at x'))
    await expect(
      dispatchEfficiencyBridge({
        type: 'overseer:efficiency.turns',
        payload: { chatContextId: 'x' },
      }),
    ).rejects.toThrow('No agent-run transcript at x')
  })

  it('passes other messages through', async () => {
    expect(await dispatchEfficiencyBridge({ type: 'overseer:toolCalls.stats' })).toBeUndefined()
    expect(getEfficiencyStats).not.toHaveBeenCalled()
  })
})

describe('efficiencyQueryOf', () => {
  it('keeps only the fields the backend reads, each of its own kind', () => {
    expect(
      efficiencyQueryOf({
        sinceDays: 7,
        kind: 'cold-start',
        projectId: 'p1',
        model: 'm',
        role: 'judge',
        agentRunId: 'ar1',
        limit: 5,
        extra: true,
      }),
    ).toEqual({
      sinceDays: 7,
      kind: 'cold-start',
      projectId: 'p1',
      model: 'm',
      role: 'judge',
      agentRunId: 'ar1',
      limit: 5,
    })
    expect(
      efficiencyQueryOf({
        sinceDays: Number.NaN,
        kind: 'slow',
        role: '',
        model: 3,
        limit: 1.5,
      }),
    ).toEqual({})
    expect(efficiencyQueryOf({ limit: 0 })).toEqual({})
    expect(efficiencyQueryOf({ kind: 'uncached-input' })).toEqual({ kind: 'uncached-input' })
    expect(efficiencyQueryOf({ kind: 'job-overran' })).toEqual({ kind: 'job-overran' })
    expect(efficiencyQueryOf({ kind: 'provider-cache-miss' })).toEqual({
      kind: 'provider-cache-miss',
    })
    expect(efficiencyQueryOf(null)).toEqual({})
    expect(efficiencyQueryOf('x')).toEqual({})
  })
})
