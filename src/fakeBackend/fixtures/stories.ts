import type { Feature, Story } from '../../headless/api/generated/types.gen'
import { BACKEND_REQUEST, UI_REQUEST } from './featureRequests'
import { FAKE_PROJECT_ID } from './projects'
import { FAKE_AT, FAKE_STAMP } from './stamps'

const feature = (over: Pick<Feature, 'id' | 'title' | 'status'> & Partial<Feature>): Feature => ({
  description: `${over.title}.`,
  context: [],
  ...FAKE_STAMP,
  ...over,
})

export const STORY = {
  id: 's7',
  title: 'Agent-to-agent chat messaging',
  description: 'Let one agent’s chat send a message to another’s.',
  status: 'in_progress',
  features: [
    feature({ id: 'f1', title: 'Send a message', status: 'done', completedAt: FAKE_AT }),
    feature({ id: 'f2', title: 'Reply in thread', status: 'in_progress' }),
    feature({ id: 'f3', title: 'Read receipts', status: 'pending', blockers: ['f2'] }),
  ],
  ...FAKE_STAMP,
} satisfies Story

export const DONE_STORY: Story = {
  id: 's6',
  title: 'Let unit tests watch their files',
  description: 'Run the tests again when a file changes.',
  status: 'done',
  features: [feature({ id: 'f4', title: 'Watch mode', status: 'done', completedAt: FAKE_AT })],
  ...FAKE_STAMP,
  completedAt: FAKE_AT,
}

export const EMPTY_STORY: Story = {
  id: 's8',
  title: 'Conflict-safe editing',
  description: '',
  status: 'pending',
  features: [],
  ...FAKE_STAMP,
}

const queuedStory = (id: string, title: string, description: string): Story => ({
  id,
  title,
  description,
  status: 'pending',
  features: [feature({ id: `${id}-f1`, title, status: 'pending' })],
  ...FAKE_STAMP,
})

/** Unstarted stories the work queue holds, waits on, and offers to add. */
export const QUEUE_STORIES = {
  density: queuedStory('s9', 'Board view density', 'Tighter cards on the board.'),
  annotations: queuedStory('s10', 'Annotations redesign', 'Redesign how notes sit on the page.'),
  emptyStates: queuedStory('s11', 'Empty states copy', 'Say what to do on every empty page.'),
} as const

const requestStory = (storyId: string, title: string, blocker: string): Story => ({
  id: storyId,
  title,
  description: title,
  status: 'blocked',
  features: [feature({ id: `${storyId}-f1`, title, status: 'blocked', rejection: blocker })],
  blockers: [blocker],
  ...FAKE_STAMP,
})

/** The story a moved feature went to, in another project of the group. */
export const MOVED_TARGET_STORY: Story = {
  id: '7d0c1a52-3f4e-4b8a-9c21-5e6f7a8b9c0d',
  title: 'Video in its own package',
  description: 'Recording, trimming and joining videos, as a package of their own.',
  status: 'pending',
  features: [
    feature({
      id: 'a3b4c5d6-e7f8-4901-8a2b-3c4d5e6f7a8b',
      title: 'Trim and join clips',
      status: 'pending',
    }),
  ],
  ...FAKE_STAMP,
}

/** A story one of whose features was moved to another project's story. */
export const MOVED_STORY: Story = {
  id: 's-recordings',
  title: 'Run recordings',
  description: 'Record a run’s screen and show it on its sign-off.',
  status: 'in_progress',
  features: [
    feature({
      id: 'f-record',
      title: 'Record a run’s screen',
      status: 'done',
      completedAt: FAKE_AT,
    }),
    feature({
      id: 'f-trim-here',
      title: 'Trim and join clips',
      status: 'moved',
      movedTo: {
        projectId: 'thefactory-backend',
        storyId: MOVED_TARGET_STORY.id,
        featureId: MOVED_TARGET_STORY.features[0]!.id,
      },
    }),
    feature({ id: 'f-show', title: 'Show the video on the sign-off', status: 'in_progress' }),
    feature({ id: 'f-keep', title: 'Keep videos 30 days', status: 'pending' }),
  ],
  ...FAKE_STAMP,
}

/** A project's stories, in the order the list shows them. Any project not named here has none. */
export const FAKE_STORIES_BY_PROJECT: Record<string, Story[]> = {
  [FAKE_PROJECT_ID]: [
    STORY,
    EMPTY_STORY,
    QUEUE_STORIES.density,
    QUEUE_STORIES.annotations,
    QUEUE_STORIES.emptyStates,
    DONE_STORY,
  ],
  'thefactory-backend': [
    requestStory(
      BACKEND_REQUEST.handling.storyId,
      BACKEND_REQUEST.title,
      BACKEND_REQUEST.statusReason,
    ),
    MOVED_TARGET_STORY,
  ],
  'thefactory-ui': [
    requestStory(UI_REQUEST.handling.storyId, UI_REQUEST.title, UI_REQUEST.statusReason),
    MOVED_STORY,
  ],
}
