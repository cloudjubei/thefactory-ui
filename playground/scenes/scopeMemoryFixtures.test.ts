import { describe, expect, it } from 'vitest'
import type { ScopeMemory, ScopeMemoryEdit } from 'thefactory-tools/types'
import { scopeMemoryChanged, scopeMemoryEditOf } from 'thefactory-ui/headless'

import { SCOPE_MEMORY_SCENE_NOW, scopeMemoryRoutes } from './scopeMemoryFixtures'

const PATH = '/api/v1/projects/{projectId}/scope-memory'
const PARAMS = { projectId: 'p' }
const NOW = SCOPE_MEMORY_SCENE_NOW()

describe('the memory scenes’ save', () => {
  it.each([
    ['a rewording', { kind: 'decision', text: 'Merge into main.' }],
    ['another kind', { kind: 'watch', text: 'Group runs merge into main, never dev.' }],
  ] as const)('keeps what the drawer shows for %s', async (_name, entry) => {
    const routes = scopeMemoryRoutes('normal')
    const query = new URLSearchParams()
    const read = (await routes[PATH]!(PARAMS, query, undefined)) as ScopeMemory
    const change = { kind: 'edit', key: read.entries[0]!.key, entry } as const
    const edit = scopeMemoryEditOf(read, [change]) as ScopeMemoryEdit
    const saved = (await routes[`PUT ${PATH}`]!(PARAMS, query, edit)) as ScopeMemory
    expect(saved.entries).toEqual(scopeMemoryChanged(read, [change], NOW).entries)
    expect(saved.entries[0]).toMatchObject({ ...entry, by: 'person', lastAt: NOW })
  })
})
