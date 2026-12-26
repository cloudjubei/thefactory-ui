import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useRunCauseGroup } from './useRunCauseGroup'

const mocks = vi.hoisted(() => ({
  answer: vi.fn<(runId: string) => Promise<void>>(),
  read: vi.fn(),
}))
vi.mock('../api/ApiContext', () => ({ useOptionalApi: () => API }))
vi.mock('../api/supervisorApi', () => ({
  answerScopeStop: mocks.answer,
  readScopeStops: mocks.read,
}))
const API = { client: 'web' }
const SCOPE = { kind: 'project' as const, projectId: 'recipes' }
const refusal = (status: number, code?: string) => ({
  isAxiosError: true,
  response: { status, data: { code } },
})

const parked = (id: string) => ({ id, scope: SCOPE, status: 'parked' as const })

beforeEach(() => {
  mocks.answer.mockReset().mockResolvedValue(undefined)
  mocks.read.mockResolvedValue({
    stops: ['a', 'b', 'c'].map((runId) => ({
      runId,
      parkedAt: 7,
      title: `Run ${runId}`,
      scope: SCOPE,
    })),
    causes: [{ key: 'disk', runIds: ['a', 'b', 'c'] }],
  })
})

const opened = async (run = parked('a')) => {
  const hook = renderHook(({ at, page }) => useRunCauseGroup(at, page), {
    initialProps: { at: run as Parameters<typeof useRunCauseGroup>[0], page: 'page' },
  })
  await waitFor(() => expect(hook.result.current.view?.count).toBe(3))
  return hook
}

describe('useRunCauseGroup', () => {
  it('names each run that did not take the answer, moved on apart from failed, still once this run goes on', async () => {
    mocks.answer.mockImplementation(async (runId) => {
      throw runId === 'b' ? refusal(409, 'stop-moved-on') : refusal(500)
    })
    const { result, rerender } = await opened()
    await act(async () => result.current.answerOthers('retry', 'Go'))
    expect(mocks.answer.mock.calls).toEqual([
      ['b', 7, 'retry', 'web', 'Go'],
      ['c', 7, 'retry', 'web', 'Go'],
    ])
    rerender({ at: { ...parked('a'), status: 'running' }, page: 'page' })
    expect(result.current.missed).toHaveLength(2)
    rerender({ at: { ...parked('page'), status: 'running' }, page: 'page' })
    expect(result.current.view).toBeUndefined()
    expect(result.current.missed).toEqual([
      { runId: 'b', title: 'Run b', scope: SCOPE, why: 'moved-on' },
      { runId: 'c', title: 'Run c', scope: SCOPE, why: 'failed' },
    ])
    act(() => result.current.closeMissed('b'))
    expect(result.current.missed.map((run) => run.runId)).toEqual(['c'])
  })

  it('says nothing when every run took it, nor on another run’s page', async () => {
    const { result, rerender } = await opened()
    await act(async () => result.current.answerOthers('retry'))
    expect(result.current.missed).toEqual([])
    mocks.answer.mockRejectedValue(refusal(409, 'stop-moved-on'))
    await act(async () => result.current.answerOthers('retry'))
    expect(result.current.missed).toHaveLength(2)
    rerender({ at: parked('a'), page: 'z' })
    expect(result.current.missed).toEqual([])
  })

  it('sends nothing to the others when the answer is for this run alone', async () => {
    const { result } = await opened()
    act(() => result.current.setAnswerScope('one'))
    await act(async () => result.current.answerOthers('retry'))
    expect(mocks.answer).not.toHaveBeenCalled()
  })
})
