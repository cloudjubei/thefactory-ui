import { describe, expect, it } from 'vitest'

import { FakeWorkQueues } from './FakeWorkQueues'
import { FAKE_GROUP_ID, FAKE_PROJECT_ID } from './fixtures/projects'
import { EMPTY_STORY, QUEUE_STORIES } from './fixtures/stories'
import {
  FAKE_QUEUE_BLOCKED,
  FAKE_QUEUE_GROUP_STORY,
  FAKE_QUEUE_NEXT,
  FAKE_QUEUE_NOT_READY,
} from './fixtures/workQueue'

const PROJECT = { kind: 'project', projectId: FAKE_PROJECT_ID } as const
const GROUP = { kind: 'group', groupId: FAKE_GROUP_ID } as const
const OVERSEER = { kind: 'overseer' } as const
const EMPTY_STATES = {
  kind: 'story',
  projectId: FAKE_PROJECT_ID,
  storyId: QUEUE_STORIES.emptyStates.id,
} as const

const refuse = (status: number, message: string): never => {
  throw new Error(`${status} ${message}`)
}

describe('FakeWorkQueues', () => {
  it('reads the project’s seeded queue: next, waiting on blockers, not ready, and a story to add', () => {
    const read = new FakeWorkQueues().read(PROJECT, refuse)
    expect(read.scope).toEqual(PROJECT)
    expect(read.entries).toEqual([FAKE_QUEUE_NEXT, FAKE_QUEUE_BLOCKED, FAKE_QUEUE_NOT_READY])
    expect(Object.values(read.states)).toEqual([
      { ready: true },
      { waitingOn: [EMPTY_STORY.title] },
      { ready: false },
    ])
    expect(read.titles[`story:${FAKE_PROJECT_ID}/${EMPTY_STORY.id}`]).toBe(EMPTY_STORY.title)
    expect(read.wheres[`story:${FAKE_PROJECT_ID}/${EMPTY_STORY.id}`]).toBe('TheFactory Tools')
    expect(read.candidates.map((c) => c.entry)).toContainEqual(EMPTY_STATES)
  })

  it('seeds the group’s and the Overseer’s queues too', () => {
    const queues = new FakeWorkQueues()
    expect(queues.read(GROUP, refuse).entries[0]).toEqual(FAKE_QUEUE_GROUP_STORY)
    expect(queues.read(OVERSEER, refuse).entries).toHaveLength(3)
  })

  it('reads an empty queue for a scope it holds with nothing seeded', () => {
    const read = new FakeWorkQueues().read({ kind: 'project', projectId: 'thefactory-ui' }, refuse)
    expect(read.entries).toEqual([])
    expect(read.candidates.length).toBeGreaterThan(0)
  })

  it('adds work last or at a place, keeps it across reads, and stops offering it', () => {
    const queues = new FakeWorkQueues()
    expect(queues.add(PROJECT, EMPTY_STATES, 0, refuse).entries[0]).toEqual(EMPTY_STATES)
    const read = queues.read(PROJECT, refuse)
    expect(read.entries[0]).toEqual(EMPTY_STATES)
    expect(read.states[`story:${FAKE_PROJECT_ID}/${EMPTY_STATES.storyId}`]).toEqual({ ready: true })
    expect(read.candidates.map((c) => c.entry)).not.toContainEqual(EMPTY_STATES)
    const last = new FakeWorkQueues().add(PROJECT, EMPTY_STATES, undefined, refuse)
    expect(last.entries.at(-1)).toEqual(EMPTY_STATES)
  })

  it('refuses work already queued, another scope’s work, and work it does not hold', () => {
    const queues = new FakeWorkQueues()
    expect(() => queues.add(PROJECT, FAKE_QUEUE_NEXT, undefined, refuse)).toThrow(
      `409 story:${FAKE_PROJECT_ID}/${EMPTY_STORY.id} is already in the queue.`,
    )
    expect(() => queues.add(PROJECT, FAKE_QUEUE_GROUP_STORY, undefined, refuse)).toThrow(/^400 /)
    expect(() =>
      queues.add(PROJECT, { ...EMPTY_STATES, storyId: 'nope' }, undefined, refuse),
    ).toThrow(`404 ${FAKE_PROJECT_ID} has no story nope.`)
  })

  it('moves and removes, kept across reads', () => {
    const queues = new FakeWorkQueues()
    expect(queues.move(PROJECT, FAKE_QUEUE_NOT_READY, 0, refuse).entries[0]).toEqual(
      FAKE_QUEUE_NOT_READY,
    )
    expect(queues.remove(PROJECT, FAKE_QUEUE_NEXT, refuse).entries).toEqual([
      FAKE_QUEUE_NOT_READY,
      FAKE_QUEUE_BLOCKED,
    ])
    expect(queues.read(PROJECT, refuse).entries).toEqual([FAKE_QUEUE_NOT_READY, FAKE_QUEUE_BLOCKED])
  })

  it('changes one scope’s queue without the others', () => {
    const queues = new FakeWorkQueues()
    queues.remove(PROJECT, FAKE_QUEUE_NOT_READY, refuse)
    expect(queues.read(GROUP, refuse).entries).toContainEqual(FAKE_QUEUE_NOT_READY)
  })

  it('refuses a project or group it does not hold, on every call', () => {
    const queues = new FakeWorkQueues()
    const nope = { kind: 'project', projectId: 'nope' } as const
    expect(() => queues.read(nope, refuse)).toThrow('404 Project nope not found.')
    expect(() => queues.add(nope, EMPTY_STATES, undefined, refuse)).toThrow(/^404 /)
    expect(() => queues.move(nope, EMPTY_STATES, 0, refuse)).toThrow(/^404 /)
    expect(() => queues.remove({ kind: 'group', groupId: 'nope' }, EMPTY_STATES, refuse)).toThrow(
      '404 Group nope not found.',
    )
  })

  it('keeps each instance’s queues to itself', () => {
    new FakeWorkQueues().remove(PROJECT, FAKE_QUEUE_NEXT, refuse)
    expect(new FakeWorkQueues().read(PROJECT, refuse).entries).toContainEqual(FAKE_QUEUE_NEXT)
  })
})
