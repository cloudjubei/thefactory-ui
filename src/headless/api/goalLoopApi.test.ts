import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))
vi.mock('./generated/client.gen', () => ({ client }))

import {
  goOnGoalLoop,
  lookAtGoalLoop,
  raiseGoalLoopBudget,
  readGoalLoop,
  readGoalLoopDiff,
  reviveGoalLoop,
  signOffGoalLoop,
  startGoalLoop,
  stopGoalLoop,
} from './goalLoopApi'

const VIA = { decidedVia: 'web' } as const

beforeEach(() => {
  client.get.mockReset().mockResolvedValue({ data: 'answer' })
  client.post.mockReset().mockResolvedValue({ data: 'answer' })
})

describe('the goal loop’s calls', () => {
  it('reads a project’s answer, its id encoded', async () => {
    expect(await readGoalLoop('web app')).toBe('answer')
    expect(client.get).toHaveBeenCalledWith({
      url: '/api/v1/projects/web%20app/goal-loop',
      throwOnError: true,
    })
  })

  it.each([
    ['stop', () => stopGoalLoop('a b', VIA), VIA],
    ['revive', () => reviveGoalLoop('a b', VIA), VIA],
    ['go-on', () => goOnGoalLoop('a b', VIA), VIA],
    ['look', () => lookAtGoalLoop('a b'), {}],
    ['budget', () => raiseGoalLoopBudget('a b', { ...VIA, byUsd: 250 }), { ...VIA, byUsd: 250 }],
    [
      'sign-off',
      () => signOffGoalLoop('a b', { ...VIA, choice: 'reject', note: 'No', commit: 'c' }),
      { ...VIA, choice: 'reject', note: 'No', commit: 'c' },
    ],
  ])('sends %s to the loop, and answers what came back', async (action, call, body) => {
    expect(await call()).toBe('answer')
    expect(client.post).toHaveBeenCalledTimes(1)
    expect(client.post.mock.calls[0]![0]).toMatchObject({
      url: `/api/v1/goal-loops/a%20b/${action}`,
      body,
      throwOnError: true,
    })
  })

  it('starts one with the agent in a launch’s own fields', async () => {
    const body = { ...VIA, goalId: 'g', spendCapUsd: 250, runner: 'cli', cliTool: 'codex' } as const
    await startGoalLoop(body)
    expect(client.post.mock.calls[0]![0]).toMatchObject({ url: '/api/v1/goal-loops', body })
  })

  it('reads a change between its two ends, with its text', async () => {
    client.post.mockResolvedValue({ data: { files: [] } })
    expect(await readGoalLoopDiff('p', { from: 'a', commit: 'b' })).toEqual({ files: [] })
    expect(client.post.mock.calls[0]![0]).toMatchObject({
      url: '/api/v1/projects/{projectId}/git/diff-summary',
      path: { projectId: 'p' },
      body: { baseRef: 'a', headRef: 'b', includePatch: true },
    })
  })
})
