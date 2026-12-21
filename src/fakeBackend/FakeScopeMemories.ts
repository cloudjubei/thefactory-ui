import type { ScopeMemory, WorkQueueScope } from 'thefactory-tools/types'

import { FAKE_SCOPE_MEMORY_REFUSED } from './fakeWorkQueueConstants'
import { fakeScopeMemoryEditOf, fakeScopeMemoryReplaced } from './fakeScopeMemoryUtils'
import type { FakeWorkRefuse } from './fakeWorkQueueTypes'
import { fakeScopeKey, fakeScopeMissing } from './fakeWorkQueueUtils'
import {
  FAKE_OVERSEER_SCOPE_MEMORY_ENTRIES,
  FAKE_SCOPE_MEMORY_ENTRIES,
  FAKE_SCOPE_MEMORY_MEANWHILE,
  fakeScopeMemoryOf,
} from './fixtures/scopeMemory'
import { FAKE_GROUP_ID, FAKE_PROJECT_ID } from './fixtures/projects'

/**
 * Each scope's memory, set whole by the person against the version they read
 * as the real backend sets it. The sample project and the Overseer start with
 * entries, other scopes empty. In the sample group a manager adds an entry
 * just before the first save, so that save is refused as stale (409) with the
 * memory as it is — the path the client makes its edit again on. One per
 * route table, so each fake server starts from the seed.
 */
export class FakeScopeMemories {
  private readonly _memories = new Map<string, ScopeMemory>([
    [
      fakeScopeKey({ kind: 'project', projectId: FAKE_PROJECT_ID }),
      fakeScopeMemoryOf(FAKE_SCOPE_MEMORY_ENTRIES),
    ],
    [
      fakeScopeKey({ kind: 'group', groupId: FAKE_GROUP_ID }),
      fakeScopeMemoryOf(FAKE_SCOPE_MEMORY_ENTRIES),
    ],
    [fakeScopeKey({ kind: 'overseer' }), fakeScopeMemoryOf(FAKE_OVERSEER_SCOPE_MEMORY_ENTRIES)],
  ])
  private readonly _meanwhile = new Set([fakeScopeKey({ kind: 'group', groupId: FAKE_GROUP_ID })])

  private readonly now: () => number

  constructor(now: () => number = Date.now) {
    this.now = now
  }

  read(scope: WorkQueueScope, refuse: FakeWorkRefuse): ScopeMemory {
    const missing = fakeScopeMissing(scope)
    if (missing) return refuse(404, missing)
    return this._memories.get(fakeScopeKey(scope)) ?? { version: 0, entries: [] }
  }

  save(scope: WorkQueueScope, body: unknown, refuse: FakeWorkRefuse): ScopeMemory {
    const current = this.read(scope, refuse)
    const read = fakeScopeMemoryEditOf(body)
    if ('error' in read) return refuse(400, read.error)
    const key = fakeScopeKey(scope)
    const before = this._meanwhile.delete(key)
      ? this.kept(key, {
          version: current.version + 1,
          updatedAt: this.now(),
          entries: [...current.entries, FAKE_SCOPE_MEMORY_MEANWHILE],
        })
      : current
    if (read.edit.version !== before.version) {
      return refuse(409, FAKE_SCOPE_MEMORY_REFUSED.conflict, { memory: before })
    }
    return this.kept(key, fakeScopeMemoryReplaced(before, read.edit, this.now()))
  }

  private kept(key: string, memory: ScopeMemory): ScopeMemory {
    this._memories.set(key, memory)
    return memory
  }
}
