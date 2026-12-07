import type { WorkQueue, WorkQueueEntry, WorkQueueScope } from 'thefactory-tools/types'

import type { WorkQueueRead } from '../headless/api/generated/types.gen'
import {
  fakeQueueWithAdded,
  fakeQueueWithMoved,
  fakeQueueWithRemoved,
  fakeWorkKey,
} from './fakeQueueEntryUtils'
import { FAKE_WORK_QUEUE_REFUSED } from './fakeWorkQueueConstants'
import type { FakeWorkRefuse } from './fakeWorkQueueTypes'
import {
  fakeQueueCandidates,
  fakeQueueEntryRefusal,
  fakeScopeKey,
  fakeScopeMissing,
  fakeWorkNotFound,
  fakeWorkOf,
} from './fakeWorkQueueUtils'
import { FAKE_SEEDED_QUEUES } from './fixtures/workQueue'

/**
 * Each scope's work queue — a project's, a group's, the whole Overseer's — as
 * the real routes keep it: seeded for the fake's project, group and the
 * Overseer, read with each entry's state, title and place and the work it may
 * add, and changed by add, move and remove. One per route table, so each fake
 * server starts from the seed.
 */
export class FakeWorkQueues {
  private readonly _queues = new Map<string, WorkQueueEntry[]>(
    FAKE_SEEDED_QUEUES.map(({ scope, entries }) => [fakeScopeKey(scope), [...entries]]),
  )

  read(scope: WorkQueueScope, refuse: FakeWorkRefuse): WorkQueueRead {
    const entries = this._entries(scope, refuse)
    const read: WorkQueueRead = {
      scope,
      entries,
      states: {},
      titles: {},
      wheres: {},
      candidates: fakeQueueCandidates(scope, entries),
    }
    for (const entry of entries) {
      const work = fakeWorkOf(entry)
      if (!work) continue
      const key = fakeWorkKey(entry)
      read.states[key] = work.state
      read.titles[key] = work.title
      read.wheres[key] = work.where
    }
    return read
  }

  add(
    scope: WorkQueueScope,
    entry: WorkQueueEntry,
    index: number | undefined,
    refuse: FakeWorkRefuse,
  ): WorkQueue {
    const entries = this._entries(scope, refuse)
    const refusal = fakeQueueEntryRefusal(scope, entry)
    if (refusal) return refuse(400, refusal)
    if (!fakeWorkOf(entry)) return refuse(404, fakeWorkNotFound(entry))
    const key = fakeWorkKey(entry)
    if (entries.some((queued) => fakeWorkKey(queued) === key)) {
      return refuse(409, FAKE_WORK_QUEUE_REFUSED.duplicate(key))
    }
    return this._set(scope, fakeQueueWithAdded(entries, entry, index))
  }

  move(
    scope: WorkQueueScope,
    entry: WorkQueueEntry,
    index: number,
    refuse: FakeWorkRefuse,
  ): WorkQueue {
    return this._set(scope, fakeQueueWithMoved(this._entries(scope, refuse), entry, index))
  }

  remove(scope: WorkQueueScope, entry: WorkQueueEntry, refuse: FakeWorkRefuse): WorkQueue {
    return this._set(scope, fakeQueueWithRemoved(this._entries(scope, refuse), entry))
  }

  private _entries(scope: WorkQueueScope, refuse: FakeWorkRefuse): WorkQueueEntry[] {
    const missing = fakeScopeMissing(scope)
    if (missing) return refuse(404, missing)
    return this._queues.get(fakeScopeKey(scope)) ?? []
  }

  private _set(scope: WorkQueueScope, entries: WorkQueueEntry[]): WorkQueue {
    this._queues.set(fakeScopeKey(scope), entries)
    return { scope, entries: [...entries] }
  }
}
