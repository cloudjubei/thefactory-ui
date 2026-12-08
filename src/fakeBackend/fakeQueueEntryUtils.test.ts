import { describe, expect, it } from 'vitest'

import {
  fakeQueueWithAdded,
  fakeQueueWithMoved,
  fakeQueueWithRemoved,
  fakeWorkKey,
} from './fakeQueueEntryUtils'

const a = { kind: 'story', projectId: 'p', storyId: 'a' } as const
const b = { kind: 'story', projectId: 'p', storyId: 'b' } as const
const c = { kind: 'groupStory', groupId: 'g', groupStoryId: 'c' } as const

describe('fakeWorkKey', () => {
  it('keys a story and a group story as the queue does, whatever planning says', () => {
    expect(fakeWorkKey(a)).toBe('story:p/a')
    expect(fakeWorkKey({ ...a, planning: false })).toBe('story:p/a')
    expect(fakeWorkKey(c)).toBe('groupStory:g/c')
  })
})

describe('fakeQueueWithAdded', () => {
  it('adds last when no place is given, and clamps a place to either end', () => {
    expect(fakeQueueWithAdded([a], b)).toEqual([a, b])
    expect(fakeQueueWithAdded([a, b], c, 1)).toEqual([a, c, b])
    expect(fakeQueueWithAdded([a], c, -3)).toEqual([c, a])
    expect(fakeQueueWithAdded([a], c, 99)).toEqual([a, c])
    expect(fakeQueueWithAdded([a], c, Number.NaN)).toEqual([a, c])
  })
})

describe('fakeQueueWithMoved', () => {
  it('moves queued work to a place, and leaves the queue be for work not in it', () => {
    expect(fakeQueueWithMoved([a, b, c], c, 0)).toEqual([c, a, b])
    expect(fakeQueueWithMoved([a, b], a, 5)).toEqual([b, a])
    expect(fakeQueueWithMoved([a], c, 0)).toEqual([a])
  })
})

describe('fakeQueueWithRemoved', () => {
  it('takes the work off, by its key', () => {
    expect(fakeQueueWithRemoved([a, b], { ...b, planning: false })).toEqual([a])
    expect(fakeQueueWithRemoved([a], c)).toEqual([a])
  })
})
