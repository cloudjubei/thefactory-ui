import { describe, expect, it } from 'vitest'

import { FakeScopeMemories } from './FakeScopeMemories'
import { FAKE_GROUP_ID, FAKE_PROJECT_ID } from './fixtures/projects'
import {
  FAKE_OVERSEER_SCOPE_MEMORY_ENTRIES,
  FAKE_SCOPE_MEMORY_ENTRIES,
  FAKE_SCOPE_MEMORY_MEANWHILE,
} from './fixtures/scopeMemory'

const PROJECT = { kind: 'project', projectId: FAKE_PROJECT_ID } as const
const GROUP = { kind: 'group', groupId: FAKE_GROUP_ID } as const
const OVERSEER = { kind: 'overseer' } as const
const NOW = 1_900_000_000_000

class Refused extends Error {
  readonly status: number
  readonly extra: Record<string, unknown> | undefined

  constructor(status: number, message: string, extra?: Record<string, unknown>) {
    super(`${status} ${message}`)
    this.status = status
    this.extra = extra
  }
}

const refuse = (status: number, message: string, extra?: Record<string, unknown>): never => {
  throw new Refused(status, message, extra)
}

const refusal = (act: () => unknown): Refused => {
  try {
    act()
  } catch (err) {
    if (err instanceof Refused) return err
  }
  throw new Error('not refused')
}

const keep = (version: number) => ({
  version,
  entries: FAKE_SCOPE_MEMORY_ENTRIES.map(({ kind, text, key }) => ({ kind, text, key })),
})

describe('FakeScopeMemories', () => {
  it('reads the sample project’s, group’s and Overseer’s memory, an empty one elsewhere, and refuses an unknown scope', () => {
    const memories = new FakeScopeMemories()
    expect(memories.read(PROJECT, refuse)).toEqual({
      version: 1,
      entries: FAKE_SCOPE_MEMORY_ENTRIES,
    })
    expect(memories.read(GROUP, refuse).entries).toEqual(FAKE_SCOPE_MEMORY_ENTRIES)
    expect(memories.read(OVERSEER, refuse).entries).toEqual(FAKE_OVERSEER_SCOPE_MEMORY_ENTRIES)
    expect(memories.read({ kind: 'project', projectId: 'thefactory-ui' }, refuse)).toEqual({
      version: 0,
      entries: [],
    })
    expect(
      refusal(() => memories.read({ kind: 'project', projectId: 'nope' }, refuse)).status,
    ).toBe(404)
  })

  it('saves the whole list against the version read, keeping each entry’s history by key', () => {
    const memories = new FakeScopeMemories(() => NOW)
    const edit = keep(1)
    edit.entries[0] = { ...edit.entries[0]!, text: 'Group runs merge into main.' }
    edit.entries.push({ kind: 'watch', text: 'A new one.' } as (typeof edit.entries)[number])
    const saved = memories.save(PROJECT, edit, refuse)
    expect(saved.version).toBe(2)
    expect(saved.entries).toHaveLength(10)
    expect(saved.entries[0]).toEqual({
      ...FAKE_SCOPE_MEMORY_ENTRIES[0],
      text: 'Group runs merge into main.',
      lastAt: NOW,
    })
    expect(saved.entries[2]).toEqual(FAKE_SCOPE_MEMORY_ENTRIES[2])
    expect(saved.entries[9]).toMatchObject({
      kind: 'watch',
      text: 'A new one.',
      by: 'person',
      at: NOW,
    })
    expect(memories.read(PROJECT, refuse)).toEqual(saved)
  })

  it('counts a moved entry as the person’s, just reported, and the same words twice as one', () => {
    const memories = new FakeScopeMemories(() => NOW)
    const edit = keep(1)
    edit.entries[3] = { ...edit.entries[3]!, kind: 'watch' }
    const twice = { kind: 'fault', text: 'The cache is cold.' } as (typeof edit.entries)[number]
    edit.entries.push(twice, { ...twice, text: 'The cache is COLD' })
    const saved = memories.save(PROJECT, edit, refuse)
    expect(saved.entries[3]).toEqual({
      ...FAKE_SCOPE_MEMORY_ENTRIES[3],
      kind: 'watch',
      by: 'person',
      lastAt: NOW,
    })
    expect(saved.entries).toHaveLength(10)
    expect(saved.entries[9]).toMatchObject({ text: 'The cache is cold.', seen: 2 })
  })

  it('refuses a save made on an older version with the memory as it is', () => {
    const memories = new FakeScopeMemories()
    memories.save(PROJECT, keep(1), refuse)
    const stale = refusal(() => memories.save(PROJECT, keep(1), refuse))
    expect(stale.status).toBe(409)
    expect(stale.message).toBe(
      '409 The scope memory changed since it was read: make the edit again on the memory as it is now.',
    )
    expect(stale.extra?.memory).toEqual(memories.read(PROJECT, refuse))
  })

  it('in the sample group, meets a manager’s entry on the first save, then saves the edit made again on it', () => {
    const memories = new FakeScopeMemories()
    const first = refusal(() => memories.save(GROUP, keep(1), refuse))
    expect(first.status).toBe(409)
    const now = first.extra?.memory as ReturnType<FakeScopeMemories['read']>
    expect(now.version).toBe(2)
    expect(now.entries.at(-1)).toEqual(FAKE_SCOPE_MEMORY_MEANWHILE)
    const again = {
      version: 2,
      entries: now.entries.map(({ kind, text, key }) => ({ kind, text, key })),
    }
    expect(memories.save(GROUP, again, refuse).version).toBe(3)
  })

  it('refuses an edit the backend refuses, saying why', () => {
    const memories = new FakeScopeMemories()
    expect(refusal(() => memories.save(OVERSEER, { entries: [] }, refuse)).message).toBe(
      '400 `version` is the version the edit was made against.',
    )
    const long = { version: 1, entries: [{ kind: 'decision', text: 'x'.repeat(241) }] }
    expect(refusal(() => memories.save(OVERSEER, long, refuse)).message).toBe(
      '400 entries[0].text is longer than 240 characters.',
    )
  })
})
