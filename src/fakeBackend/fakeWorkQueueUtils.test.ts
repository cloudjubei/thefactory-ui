import { describe, expect, it } from 'vitest'

import {
  fakeQueueCandidates,
  fakeQueueEntryRefusal,
  fakeScopeKey,
  fakeScopeMissing,
  fakeScopeProjectIds,
  fakeWorkNotFound,
  fakeWorkOf,
} from './fakeWorkQueueUtils'
import { FAKE_GROUP_STORIES } from './fixtures/account'
import { FAKE_GROUP_ID, FAKE_PROJECT_ID, FAKE_PROJECTS, MEMBERS } from './fixtures/projects'
import { DONE_STORY, EMPTY_STORY, QUEUE_STORIES, STORY } from './fixtures/stories'
import {
  FAKE_QUEUE_BLOCKED,
  FAKE_QUEUE_GROUP_STORY,
  FAKE_QUEUE_NEXT,
  FAKE_QUEUE_NOT_READY,
} from './fixtures/workQueue'

const PROJECT = { kind: 'project', projectId: FAKE_PROJECT_ID } as const
const GROUP = { kind: 'group', groupId: FAKE_GROUP_ID } as const
const OVERSEER = { kind: 'overseer' } as const
const story = (projectId: string, storyId: string) =>
  ({ kind: 'story', projectId, storyId }) as const

describe('fakeScopeKey', () => {
  it('keys each scope apart', () => {
    expect(new Set([PROJECT, GROUP, OVERSEER].map(fakeScopeKey)).size).toBe(3)
    expect(fakeScopeKey({ kind: 'project', projectId: 'a' })).not.toBe(
      fakeScopeKey({ kind: 'group', groupId: 'a' }),
    )
  })
})

describe('fakeScopeMissing', () => {
  it('finds the fake’s projects, groups and the Overseer', () => {
    expect(fakeScopeMissing(PROJECT)).toBeUndefined()
    expect(fakeScopeMissing(GROUP)).toBeUndefined()
    expect(fakeScopeMissing(OVERSEER)).toBeUndefined()
  })

  it('names a project or group it does not hold, as the backend does', () => {
    expect(fakeScopeMissing({ kind: 'project', projectId: 'nope' })).toBe('Project nope not found.')
    expect(fakeScopeMissing({ kind: 'group', groupId: 'nope' })).toBe('Group nope not found.')
  })
})

describe('fakeScopeProjectIds', () => {
  it('is one project, a group’s members, or every project', () => {
    expect(fakeScopeProjectIds(PROJECT)).toEqual([FAKE_PROJECT_ID])
    expect(fakeScopeProjectIds(GROUP)).toEqual(MEMBERS.map((m) => m.id))
    expect(fakeScopeProjectIds({ kind: 'group', groupId: 'nope' })).toEqual([])
    expect(fakeScopeProjectIds(OVERSEER)).toEqual(FAKE_PROJECTS.map((p) => p.id))
  })
})

describe('fakeQueueEntryRefusal', () => {
  it('lets a project take its own stories only', () => {
    expect(fakeQueueEntryRefusal(PROJECT, FAKE_QUEUE_NEXT)).toBeUndefined()
    expect(fakeQueueEntryRefusal(PROJECT, story('thefactory-ui', 'x'))).toBe(
      `The queue of ${FAKE_PROJECT_ID} takes only its own stories, not one of thefactory-ui.`,
    )
    expect(fakeQueueEntryRefusal(PROJECT, FAKE_QUEUE_GROUP_STORY)).toBe(
      `The queue of ${FAKE_PROJECT_ID} takes only its stories; a group story goes in its group's queue.`,
    )
  })

  it('lets a group take its group stories and its projects’ stories', () => {
    expect(fakeQueueEntryRefusal(GROUP, FAKE_QUEUE_GROUP_STORY)).toBeUndefined()
    expect(fakeQueueEntryRefusal(GROUP, story('thefactory-ui', 'x'))).toBeUndefined()
    expect(fakeQueueEntryRefusal(GROUP, story('wargames', 'x'))).toBe(
      `The queue of group ${FAKE_GROUP_ID} takes its own group stories and its projects' stories, not work of wargames.`,
    )
    expect(
      fakeQueueEntryRefusal(GROUP, { kind: 'groupStory', groupId: 'other', groupStoryId: 'x' }),
    ).toContain('not work of other.')
  })

  it('lets the Overseer take any work', () => {
    expect(fakeQueueEntryRefusal(OVERSEER, story('wargames', 'x'))).toBeUndefined()
    expect(fakeQueueEntryRefusal(OVERSEER, FAKE_QUEUE_GROUP_STORY)).toBeUndefined()
  })
})

describe('fakeWorkOf', () => {
  it('reads a story’s title, project and seeded state', () => {
    expect(fakeWorkOf(FAKE_QUEUE_BLOCKED)).toEqual({
      title: QUEUE_STORIES.density.title,
      where: 'TheFactory Tools',
      state: { waitingOn: [EMPTY_STORY.title] },
    })
    expect(fakeWorkOf(FAKE_QUEUE_NOT_READY)?.state).toEqual({ ready: false })
  })

  it('takes unseeded work as ready, or done when its story is', () => {
    expect(fakeWorkOf(story(FAKE_PROJECT_ID, QUEUE_STORIES.emptyStates.id))?.state).toEqual({
      ready: true,
    })
    expect(fakeWorkOf(story(FAKE_PROJECT_ID, DONE_STORY.id))?.state).toEqual({ done: true })
  })

  it('reads a group story’s title and group', () => {
    expect(fakeWorkOf(FAKE_QUEUE_GROUP_STORY)).toEqual({
      title: FAKE_GROUP_STORIES[0]!.title,
      where: 'Overseer',
      state: { ready: true },
    })
  })

  it('holds no work the fixtures lack', () => {
    expect(fakeWorkOf(story(FAKE_PROJECT_ID, 'nope'))).toBeUndefined()
    expect(fakeWorkOf(story('nope', 'nope'))).toBeUndefined()
    expect(
      fakeWorkOf({ kind: 'groupStory', groupId: FAKE_GROUP_ID, groupStoryId: 'nope' }),
    ).toBeUndefined()
  })
})

describe('fakeWorkNotFound', () => {
  it('says which work is not there, as the backend does', () => {
    expect(fakeWorkNotFound(story('p', 's'))).toBe('p has no story s.')
    expect(fakeWorkNotFound({ kind: 'groupStory', groupId: 'g', groupStoryId: 'x' })).toBe(
      'Group g has no group story x.',
    )
  })
})

describe('fakeQueueCandidates', () => {
  it('offers a project’s unfinished stories that are not queued', () => {
    const candidates = fakeQueueCandidates(PROJECT, [
      FAKE_QUEUE_NEXT,
      FAKE_QUEUE_BLOCKED,
      FAKE_QUEUE_NOT_READY,
    ])
    expect(candidates).toEqual([
      { entry: story(FAKE_PROJECT_ID, STORY.id), title: STORY.title, where: 'TheFactory Tools' },
      {
        entry: story(FAKE_PROJECT_ID, QUEUE_STORIES.emptyStates.id),
        title: QUEUE_STORIES.emptyStates.title,
        where: 'TheFactory Tools',
      },
    ])
  })

  it('offers a group its group stories and its projects’ stories', () => {
    const entries = fakeQueueCandidates(GROUP, []).map((c) => c.entry)
    expect(entries).toContainEqual(FAKE_QUEUE_GROUP_STORY)
    expect(entries).toContainEqual(story('thefactory-ui', expect.any(String) as string))
    expect(entries).not.toContainEqual(expect.objectContaining({ projectId: 'wargames' }))
  })

  it('offers the Overseer every group’s group stories, and a project none', () => {
    expect(fakeQueueCandidates(OVERSEER, []).map((c) => c.entry)).toContainEqual(
      FAKE_QUEUE_GROUP_STORY,
    )
    expect(fakeQueueCandidates(PROJECT, []).map((c) => c.entry.kind)).not.toContain('groupStory')
    expect(
      fakeQueueCandidates(OVERSEER, [FAKE_QUEUE_GROUP_STORY]).map((c) => c.entry),
    ).not.toContainEqual(FAKE_QUEUE_GROUP_STORY)
  })
})
