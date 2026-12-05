import type { ProcessGroupRun } from 'thefactory-tools/types'
import type { GroupRunAddLegDraft, GroupRunAddLegInput } from '../../src/headless'
import { GROUP_RUN_ADD_LEG_FROM_GROUP_STORY } from '../../src/headless'
import type { Story } from '../../src/headless/api'

export const ADD_LEG_GROUP_TITLE = 'Acme'

export const ADD_LEG_RUN = {
  id: 'gr1',
  groupId: 'acme',
  groupStoryId: 'gs1',
  title: 'ENG-214 Renewal date on the plan page',
  status: 'running',
  legs: [
    {
      id: 's-be',
      projectId: 'acme-be',
      storyId: 's-be',
      title: 'Renewal date in the plan API',
      dependsOn: [],
      status: 'running',
    },
    {
      id: 's-web',
      projectId: 'acme-web',
      storyId: 's-web',
      title: 'Renewal date on the plan page',
      dependsOn: ['s-be'],
      status: 'blocked',
    },
  ],
  startedAt: 1,
  updatedAt: 1,
} as unknown as ProcessGroupRun

const story = (id: string, title: string, statuses: string[]): Story =>
  ({
    id,
    title,
    description: '',
    status: '-',
    features: statuses.map((status, i) => ({ id: `${id}-${i}`, title: 'Feature', status })),
  }) as unknown as Story

export const ADD_LEG_DOCS_STORIES: Story[] = [
  story('d1', 'Document the renewal date', ['pending']),
  story('d2', 'Billing FAQ refresh', ['pending', 'done']),
  story('d3', 'Old pricing page', ['done']),
]

const input = (
  draft: GroupRunAddLegDraft,
  over: Partial<GroupRunAddLegInput> = {},
): GroupRunAddLegInput => ({
  projects: [
    { id: 'acme-be', title: 'acme-be' },
    { id: 'acme-web', title: 'acme-web' },
    { id: 'acme-docs', title: 'acme-docs' },
  ],
  members: ['acme-be', 'acme-web'],
  stories: draft.projectId === 'acme-docs' ? ADD_LEG_DOCS_STORIES : undefined,
  draft,
  ...over,
})

/** Each state of "Add a repo", as the dialog is drawn from it. */
export const ADD_LEG_INPUTS = {
  pickRepo: input({}),
  pickStory: input({ projectId: 'acme-docs' }),
  storiesLoading: input({ projectId: 'acme-be' }),
  noStories: input({ projectId: 'acme-be' }, { stories: [] }),
  fromGroupStory: input({ projectId: 'acme-docs', storyId: GROUP_RUN_ADD_LEG_FROM_GROUP_STORY }),
  startsAfter: input({ projectId: 'acme-docs', storyId: 'd1', after: 's-be' }),
  refused: input(
    { projectId: 'acme-docs', storyId: 'd1', after: 's-be' },
    { error: 'Its stories are still being planned: add the repo once the plan is approved.' },
  ),
} satisfies Record<string, GroupRunAddLegInput>

export const ADD_LEG_HANDED_OFF_RUN = {
  ...ADD_LEG_RUN,
  buildMode: 'on-branch',
  reviewHandoff: {
    id: 'h',
    by: 'person',
    at: 3,
    legs: {},
    held: {},
    observations: {},
    status: 'awaiting-review',
  },
} as unknown as ProcessGroupRun
