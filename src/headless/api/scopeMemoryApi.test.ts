import { beforeEach, describe, expect, it, vi } from 'vitest'

const client = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  getConfig: vi.fn(() => ({ baseURL: 'http://backend' })),
}))

vi.mock('./generated/client.gen', () => ({ client }))

import { readScopeMemory, saveScopeMemory } from './scopeMemoryApi'
import type { ScopeMemory } from 'thefactory-tools/types'

const MEMORY: ScopeMemory = { version: 4, entries: [] }
const EDIT = { version: 3, entries: [{ kind: 'decision' as const, text: 'Merge into main.' }] }

const refused = (status: number, data: unknown) =>
  Object.assign(new Error(String(status)), { isAxiosError: true, response: { status, data } })

beforeEach(() => {
  client.get.mockReset()
  client.put.mockReset()
  client.get.mockResolvedValue({ data: MEMORY })
  client.put.mockResolvedValue({ data: MEMORY })
})

describe('readScopeMemory', () => {
  it('reads a project’s, a group’s and the Overseer’s memory', async () => {
    expect(await readScopeMemory({ kind: 'project', projectId: 'p' })).toEqual(MEMORY)
    await readScopeMemory({ kind: 'group', groupId: 'g' })
    await readScopeMemory({ kind: 'overseer' })
    expect(client.get.mock.calls.map(([options]) => [options.url, options.path])).toEqual([
      ['/api/v1/projects/{projectId}/scope-memory', { projectId: 'p' }],
      ['/api/v1/groups/{groupId}/scope-memory', { groupId: 'g' }],
      ['/api/v1/scope-memory', undefined],
    ])
  })
})

describe('saveScopeMemory', () => {
  it('puts the whole edit to the scope’s route and answers the saved memory', async () => {
    expect(await saveScopeMemory({ kind: 'group', groupId: 'g' }, EDIT)).toEqual({
      kind: 'saved',
      memory: MEMORY,
    })
    await saveScopeMemory({ kind: 'project', projectId: 'p' }, EDIT)
    await saveScopeMemory({ kind: 'overseer' }, EDIT)
    expect(client.put.mock.calls.map(([options]) => [options.url, options.body])).toEqual([
      ['/api/v1/groups/{groupId}/scope-memory', EDIT],
      ['/api/v1/projects/{projectId}/scope-memory', EDIT],
      ['/api/v1/scope-memory', EDIT],
    ])
  })

  it('answers a stale edit with the memory as it is now', async () => {
    client.put.mockRejectedValueOnce(refused(409, { error: 'changed', memory: MEMORY }))
    expect(await saveScopeMemory({ kind: 'overseer' }, EDIT)).toEqual({
      kind: 'conflict',
      memory: MEMORY,
    })
  })

  it('throws any other refusal', async () => {
    client.put.mockRejectedValueOnce(refused(400, { error: 'Too long' }))
    await expect(saveScopeMemory({ kind: 'overseer' }, EDIT)).rejects.toThrow('400')
    client.put.mockRejectedValueOnce(refused(409, { error: 'no memory' }))
    await expect(saveScopeMemory({ kind: 'overseer' }, EDIT)).rejects.toThrow('409')
  })
})
