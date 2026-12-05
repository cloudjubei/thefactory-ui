import { describe, expect, it } from 'vitest'
import type { ProcessGroupRun } from 'thefactory-tools/types'

import type { Story } from '../api/generated'
import {
  groupRunAddLegBody,
  groupRunAddLegButton,
  groupRunAddLegStoryInput,
  groupRunAddLegView,
} from './groupRunAddLeg'
import {
  GROUP_RUN_ADD_LEG_FROM_GROUP_STORY,
  GROUP_RUN_ADD_LEG_NO_AFTER,
  GROUP_RUN_ADD_LEG_TEXT,
} from './groupRunAddLegConstants'
import type { GroupRunAddLegInput } from './groupRunAddLegTypes'

const group = (over: Partial<ProcessGroupRun> = {}): ProcessGroupRun =>
  ({
    id: 'gr1',
    groupId: 'factory',
    groupStoryId: 'gs1',
    title: 'Messaging',
    status: 'running',
    legs: [
      {
        id: 's-be',
        projectId: 'be',
        storyId: 's-be',
        title: 'API',
        dependsOn: [],
        status: 'running',
      },
      {
        id: 's-web',
        projectId: 'web',
        storyId: 's-web',
        title: 'Screens',
        dependsOn: ['s-be'],
        status: 'blocked',
      },
    ],
    startedAt: 1,
    updatedAt: 1,
    ...over,
  }) as ProcessGroupRun

const story = (id: string, statuses: string[]): Story =>
  ({
    id,
    title: `Story ${id}`,
    description: '',
    status: '-',
    features: statuses.map((status, i) => ({ id: `${id}-f${i}`, title: 'F', status })),
  }) as unknown as Story

const PROJECTS = [
  { id: 'be', title: 'Backend' },
  { id: 'web', title: 'Web' },
  { id: 'docs', title: 'Docs' },
]

const input = (over: Partial<GroupRunAddLegInput> = {}): GroupRunAddLegInput => ({
  projects: PROJECTS,
  members: ['be', 'web'],
  stories: undefined,
  draft: {},
  ...over,
})

describe('groupRunAddLegButton', () => {
  it('offers to add a repo while the run takes one', () => {
    expect(groupRunAddLegButton(group(), undefined)).toEqual({
      label: GROUP_RUN_ADD_LEG_TEXT.button,
    })
  })

  it('says why, in the run’s own words, when it takes none', () => {
    const view = groupRunAddLegButton(group({ status: 'cancelled', endedAt: 2 }), undefined)
    expect(view.closed).toBe('This group run has ended: start a new run for the repo instead.')
  })

  it('says a repo is being added', () => {
    expect(groupRunAddLegButton(group(), 'Docs').adding).toBe(GROUP_RUN_ADD_LEG_TEXT.adding('Docs'))
  })
})

describe('groupRunAddLegView', () => {
  it('lists every project, a project outside the group marked as joining it', () => {
    const view = groupRunAddLegView(group(), input(), 'Factory')
    expect(view.projects).toEqual([
      { value: 'be', label: 'Backend' },
      { value: 'web', label: 'Web' },
      { value: 'docs', label: 'Docs', hint: GROUP_RUN_ADD_LEG_TEXT.joins('Factory') },
    ])
    expect(view.canConfirm).toBe(false)
    expect(view.stories).toEqual([])
  })

  it('marks no project as joining while the group is not read', () => {
    const view = groupRunAddLegView(group(), input({ members: undefined }), 'Factory')
    expect(view.projects.every((p) => p.hint === undefined)).toBe(true)
  })

  it('offers the picked project’s stories with work left, not one the run already has, then one from the group story', () => {
    const view = groupRunAddLegView(
      group(),
      input({
        draft: { projectId: 'web' },
        stories: [
          story('s-web', ['pending']),
          story('a', ['done', 'pending']),
          story('b', ['done']),
        ],
      }),
      'Factory',
    )
    expect(view.stories).toEqual([
      { value: 'a', label: 'Story a' },
      { value: GROUP_RUN_ADD_LEG_FROM_GROUP_STORY, label: GROUP_RUN_ADD_LEG_TEXT.fromGroupStory },
    ])
    expect(view.storiesNote).toBeUndefined()
  })

  it.each<[string, Partial<GroupRunAddLegInput>, Partial<ProcessGroupRun>, string]>([
    ['while they are read', { stories: undefined }, {}, GROUP_RUN_ADD_LEG_TEXT.storiesLoading],
    ['when they could not be read', { storiesError: 'Down.' }, {}, 'Down.'],
    [
      'when none has work left',
      { stories: [story('b', ['done'])] },
      {},
      GROUP_RUN_ADD_LEG_TEXT.storiesNone,
    ],
    [
      'when none has work left and there is no group story',
      { stories: [] },
      { groupStoryId: undefined },
      GROUP_RUN_ADD_LEG_TEXT.storiesNoneNoGroupStory,
    ],
  ])('says so %s', (_name, over, run, note) => {
    const view = groupRunAddLegView(
      group(run),
      input({ draft: { projectId: 'docs' }, ...over }),
      'Factory',
    )
    expect(view.storiesNote).toBe(note)
  })

  it('offers no new story without a group story to start it from', () => {
    const view = groupRunAddLegView(
      group({ groupStoryId: undefined }),
      input({ draft: { projectId: 'docs' }, stories: [story('a', ['pending'])] }),
      'Factory',
    )
    expect(view.stories.map((s) => s.value)).toEqual(['a'])
  })

  it('lets it start straight away or after any leg of the run', () => {
    expect(groupRunAddLegView(group(), input(), 'Factory').after).toEqual([
      { value: GROUP_RUN_ADD_LEG_NO_AFTER, label: GROUP_RUN_ADD_LEG_TEXT.afterNone },
      { value: 's-be', label: 'Backend · API' },
      { value: 's-web', label: 'Web · Screens' },
    ])
  })

  it('says what adding it does once a repo and a story are picked', () => {
    const view = groupRunAddLegView(
      group(),
      input({
        draft: { projectId: 'docs', storyId: 'a', after: 's-be' },
        stories: [story('a', ['pending'])],
      }),
      'Factory',
    )
    expect(view.canConfirm).toBe(true)
    expect(view.summary).toBe(
      'Adds Docs working on “Story a”. Docs joins Factory first. It starts once Backend · API is ready.',
    )
  })

  it('says a new story starts from the group story, and that a member repo starts straight away', () => {
    const view = groupRunAddLegView(
      group(),
      input({
        draft: { projectId: 'be', storyId: GROUP_RUN_ADD_LEG_FROM_GROUP_STORY },
        stories: [],
      }),
      'Factory',
    )
    expect(view.summary).toBe(
      'Adds Backend on a new story started from the group story. It starts straight away.',
    )
    expect(view.canConfirm).toBe(true)
  })

  it('cannot confirm a story no longer offered, and carries the last refusal', () => {
    const view = groupRunAddLegView(
      group(),
      input({
        draft: { projectId: 'web', storyId: 's-web' },
        stories: [story('s-web', ['pending'])],
        error: 'Refused.',
      }),
      'Factory',
    )
    expect(view.canConfirm).toBe(false)
    expect(view.summary).toBeUndefined()
    expect(view.error).toBe('Refused.')
  })
})

describe('groupRunAddLegBody', () => {
  it('names the repo, its story and what it starts after, joining the group only from outside it', () => {
    expect(groupRunAddLegBody({ projectId: 'docs', storyId: 'a', after: 's-be' }, ['be'])).toEqual({
      projectId: 'docs',
      storyId: 'a',
      dependsOn: ['s-be'],
      joinGroup: true,
    })
    expect(
      groupRunAddLegBody({ projectId: 'be', storyId: 'a', after: GROUP_RUN_ADD_LEG_NO_AFTER }, [
        'be',
      ]),
    ).toEqual({ projectId: 'be', storyId: 'a', dependsOn: [], joinGroup: false })
  })
})

describe('groupRunAddLegStoryInput', () => {
  it('carries the group story’s title and description, with a line back to it', () => {
    expect(groupRunAddLegStoryInput({ title: 'Messaging', description: 'Send them.' })).toEqual({
      title: 'Messaging',
      description: `Send them.\n\n${GROUP_RUN_ADD_LEG_TEXT.partOf('Messaging')}`,
    })
    expect(groupRunAddLegStoryInput({ title: 'Messaging', description: ' ' }).description).toBe(
      GROUP_RUN_ADD_LEG_TEXT.partOf('Messaging'),
    )
  })
})
