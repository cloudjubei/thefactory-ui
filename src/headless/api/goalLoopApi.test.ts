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
  saveGoalLoopAgents,
  signOffGoalLoop,
  startGoalLoop,
  stopGoalLoop,
  tryGoalLoopAgentAgain,
} from './goalLoopApi'

const VIA = { decidedVia: 'web' } as const

beforeEach(() => {
  client.get.mockReset().mockResolvedValue({ data: 'answer' })
  client.post.mockReset().mockResolvedValue({ data: 'answer' })
})

describe('the goal loop’s calls', () => {
  it('reads a project’s answer', async () => {
    expect(await readGoalLoop('web app')).toBe('answer')
    expect(client.get.mock.calls[0]![0]).toMatchObject({
      url: '/api/v1/projects/{projectId}/goal-loop',
      path: { projectId: 'web app' },
      throwOnError: true,
    })
  })

  it.each([
    ['stop', () => stopGoalLoop('a b', VIA), VIA],
    ['revive', () => reviveGoalLoop('a b', VIA), VIA],
    ['go-on', () => goOnGoalLoop('a b', VIA), VIA],
    ['budget', () => raiseGoalLoopBudget('a b', { ...VIA, byUsd: 250 }), { ...VIA, byUsd: 250 }],
    [
      'sign-off',
      () => signOffGoalLoop('a b', { ...VIA, choice: 'reject', note: 'No', commit: 'c' }),
      { ...VIA, choice: 'reject', note: 'No', commit: 'c' },
    ],
    [
      'agents',
      () => saveGoalLoopAgents('a b', { ...VIA, agents: [{ runner: 'api' }], lastRead: [] }),
      { ...VIA, agents: [{ runner: 'api' }], lastRead: [] },
    ],
    [
      'agents/try-again',
      () => tryGoalLoopAgentAgain('a b', { ...VIA, agentAt: 1, lastRead: [] }),
      { ...VIA, agentAt: 1, lastRead: [] },
    ],
  ])('sends %s to the loop, and answers what came back', async (action, call, body) => {
    expect(await call()).toBe('answer')
    expect(client.post).toHaveBeenCalledTimes(1)
    expect(client.post.mock.calls[0]![0]).toMatchObject({
      url: `/api/v1/goal-loops/{loopId}/${action}`,
      path: { loopId: 'a b' },
      body,
      throwOnError: true,
    })
  })

  it('notes a look without a body, which its route does not take', async () => {
    expect(await lookAtGoalLoop('a b')).toBe('answer')
    expect(client.post.mock.calls[0]![0]).toMatchObject({
      url: '/api/v1/goal-loops/{loopId}/look',
      path: { loopId: 'a b' },
      throwOnError: true,
    })
    expect(client.post.mock.calls[0]![0]).not.toHaveProperty('body')
  })

  it('starts one on a project’s goal, with its agents in a launch’s own fields', async () => {
    const body = {
      ...VIA,
      projectId: 'p',
      goalId: 'g',
      spendCapUsd: 250,
      agents: [{ runner: 'cli' as const, cliTool: 'codex' }],
    }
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
