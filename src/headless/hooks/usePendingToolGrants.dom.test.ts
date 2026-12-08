import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  list: vi.fn(),
  decide: vi.fn(),
  cancel: vi.fn(),
  runs: vi.fn(),
  turn: vi.fn(),
  trust: vi.fn(),
}))
const socket = vi.hoisted(() => {
  const state = { reconnect: [] as Array<() => void> }
  const apiValue = {
    uploadChatFile: () => Promise.resolve(),
    ws: {
      on: () => () => {},
      onReconnect: (fn: () => void) => {
        state.reconnect.push(fn)
        return () => {}
      },
    },
  }
  return { state, apiValue }
})
vi.mock('../api/generated', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/generated')>()),
  listPendingCliAgentActions: api.list,
  decideCliAgentAction: api.decide,
  cancelCliAgentAction: api.cancel,
  listCliAgentRunSummaries: api.runs,
  getChatTurn: api.turn,
  trustSite: api.trust,
}))
vi.mock('../api', () => ({ useApi: () => socket.apiValue }))

import { usePendingToolGrants } from './usePendingToolGrants'
import { askDecisionSentHere, pendingChatActionsCache } from './chatAsksCache'
import { QUESTION_ACTION_KIND } from '../utils/agentQuestionConstants'
import { REMEDY_ACTION_KIND } from '../utils/agentRemedyConstants'
import type { ChatContext } from '../api/generated'

const CTX = { type: 'PROJECT', projectId: 'p1' } as unknown as ChatContext
const ctx = () => CTX
let nextId = 0
const action = (kind = 'tool-call', payload: unknown = { toolName: 'editProject' }) => ({
  id: `act-${++nextId}`,
  runId: 'r1',
  chatContextId: 'chat',
  kind,
  status: 'pending',
  payload,
  createdAt: 1,
})

async function mounted(actions: ReturnType<typeof action>[]) {
  api.list.mockResolvedValue({ data: actions })
  const hook = renderHook(() => usePendingToolGrants(ctx()))
  await waitFor(() => expect(hook.result.current.grants).toHaveLength(actions.length))
  return hook
}

beforeEach(() => {
  api.runs.mockResolvedValue({ data: [] })
  api.turn.mockResolvedValue({ data: { active: false } })
  api.decide.mockResolvedValue({ data: {} })
  api.cancel.mockResolvedValue({ data: {} })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  socket.state.reconnect = []
  pendingChatActionsCache.clear()
})

describe('usePendingToolGrants — the asks this client sent a decision for', () => {
  it('records an approval sent from here', async () => {
    const ask = action()
    const { result } = await mounted([ask])
    await act(() => result.current.grants[0]!.decide('once'))
    expect(askDecisionSentHere(ask.id)).toBe(true)
    expect(result.current.grants).toEqual([])
  })

  it('records an answer, a withdrawal and a chosen remedy sent from here', async () => {
    const question = action(QUESTION_ACTION_KIND, { question: 'Which one?' })
    const withdrawn = action(QUESTION_ACTION_KIND, { question: 'Why?' })
    const remedy = action(REMEDY_ACTION_KIND, { summary: 'Stuck', remedies: [] })
    const { result } = await mounted([question, withdrawn, remedy])
    const grant = (id: string) => result.current.grants.find((g) => g.id === id)!
    await act(() => grant(question.id).answer!('This one'))
    await act(() => grant(withdrawn.id).cancel!())
    await act(() => grant(remedy.id).dismissRemedy!())
    expect([question, withdrawn, remedy].map((a) => askDecisionSentHere(a.id))).toEqual([
      true,
      true,
      true,
    ])
  })

  it('forgets a decision the backend refused, so its row is not held as under way', async () => {
    const ask = action()
    const { result } = await mounted([ask])
    api.decide.mockRejectedValueOnce(new Error('409'))
    await act(async () => {
      await expect(result.current.grants[0]!.decide('once')).rejects.toThrow('409')
    })
    expect(askDecisionSentHere(ask.id)).toBe(false)
  })

  it('knows nothing of an ask it never decided', () => {
    expect(askDecisionSentHere('never-seen')).toBe(false)
  })
})

describe('usePendingToolGrants — an ask that leaves the list undecided here', () => {
  it('re-reads the pending list once, and keeps it when the ask is still pending', async () => {
    const ask = action()
    const { result } = await mounted([ask])
    api.list.mockResolvedValueOnce({ data: [] }).mockResolvedValueOnce({ data: [ask] })
    await act(async () => socket.state.reconnect.forEach((fn) => fn()))
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(3))
    await waitFor(() => expect(result.current.grants.map((g) => g.id)).toEqual([ask.id]))
  })

  it('re-reads only once when the ask is really gone', async () => {
    const ask = action()
    const { result } = await mounted([ask])
    api.list.mockResolvedValue({ data: [] })
    await act(async () => socket.state.reconnect.forEach((fn) => fn()))
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(3))
    await act(async () => {})
    expect(api.list).toHaveBeenCalledTimes(3)
    expect(result.current.grants).toEqual([])
  })

  it('does not re-read for an ask decided here', async () => {
    const ask = action()
    const { result } = await mounted([ask])
    await act(() => result.current.grants[0]!.decide('once'))
    api.list.mockResolvedValue({ data: [] })
    await act(async () => socket.state.reconnect.forEach((fn) => fn()))
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(2))
    await act(async () => {})
    expect(api.list).toHaveBeenCalledTimes(2)
  })
})
