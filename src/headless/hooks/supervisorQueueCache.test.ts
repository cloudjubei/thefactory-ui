import { beforeEach, describe, expect, it } from 'vitest'
import type { WorkQueueScope } from 'thefactory-tools/types'

import {
  clearSupervisorQueueCaches,
  supervisorCache,
  supervisorQueueCacheKey,
  workQueueCache,
} from './supervisorQueueCache'
import type { SupervisorShown, WorkQueueShown } from '../utils/supervisorQueueCacheTypes'

const PROJECT: WorkQueueScope = { kind: 'project', projectId: 'tools' }
const GROUP: WorkQueueScope = { kind: 'group', groupId: 'tools' }
const QUEUE: WorkQueueShown = {
  queue: { scope: PROJECT, entries: [], states: {}, titles: {}, wheres: {}, candidates: [] },
}
const SUPERVISOR: SupervisorShown = {
  record: { scope: GROUP, enabled: true, agent: true, actions: [] },
  stops: [],
  picks: {},
}

beforeEach(() => clearSupervisorQueueCaches())

describe('supervisorQueueCacheKey', () => {
  it('keys a project and a group of the same id apart', () => {
    expect(supervisorQueueCacheKey(PROJECT)).not.toBe(supervisorQueueCacheKey(GROUP))
  })

  it('keys the same scope alike', () => {
    expect(supervisorQueueCacheKey({ kind: 'overseer' })).toBe(
      supervisorQueueCacheKey({ kind: 'overseer' }),
    )
  })
})

describe('clearSupervisorQueueCaches', () => {
  it('forgets every scope’s queue and supervisor', () => {
    workQueueCache.set(supervisorQueueCacheKey(PROJECT), QUEUE)
    supervisorCache.set(supervisorQueueCacheKey(GROUP), SUPERVISOR)
    clearSupervisorQueueCaches()
    expect(workQueueCache.size).toBe(0)
    expect(supervisorCache.size).toBe(0)
  })
})
