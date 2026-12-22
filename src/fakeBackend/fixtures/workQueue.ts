import type { WorkQueueEntry, WorkQueueScope } from 'thefactory-tools/types'

import type {
  GetProcessRunSlotsResponse,
  WorkQueueEntryState,
} from '../../headless/api/generated/types.gen'
import { fakeWorkKey } from '../fakeQueueEntryUtils'
import { FAKE_GROUP_STORIES } from './account'
import { BACKEND_REQUEST, UI_REQUEST } from './featureRequests'
import { FAKE_GROUP_ID, FAKE_PROJECT_ID } from './projects'
import { EMPTY_STORY, QUEUE_STORIES, STORY } from './stories'

const story = (projectId: string, storyId: string, planning?: false): WorkQueueEntry => ({
  kind: 'story',
  projectId,
  storyId,
  ...(planning === false ? { planning } : {}),
})

const GROUP_STORY_ID = FAKE_GROUP_STORIES[0]!.id

/** Next to start: ready, nothing ahead of it. */
export const FAKE_QUEUE_NEXT = story(FAKE_PROJECT_ID, EMPTY_STORY.id)

/** Waits on the story ahead of it. */
export const FAKE_QUEUE_BLOCKED = story(FAKE_PROJECT_ID, QUEUE_STORIES.density.id)

/** Not ready, with planning off, so it does not start. */
export const FAKE_QUEUE_NOT_READY = story(FAKE_PROJECT_ID, QUEUE_STORIES.annotations.id, false)

/** The group's own group story, ready. */
export const FAKE_QUEUE_GROUP_STORY: WorkQueueEntry = {
  kind: 'groupStory',
  groupId: FAKE_GROUP_ID,
  groupStoryId: GROUP_STORY_ID,
}

const UI_REQUEST_STORY = story('thefactory-ui', UI_REQUEST.handling.storyId)
const BACKEND_REQUEST_STORY = story('thefactory-backend', BACKEND_REQUEST.handling.storyId)

/** Each scope's queue as a fresh fake server holds it, by scope. */
export const FAKE_SEEDED_QUEUES: ReadonlyArray<{
  scope: WorkQueueScope
  entries: readonly WorkQueueEntry[]
}> = [
  {
    scope: { kind: 'project', projectId: FAKE_PROJECT_ID },
    entries: [FAKE_QUEUE_NEXT, FAKE_QUEUE_BLOCKED, FAKE_QUEUE_NOT_READY],
  },
  {
    scope: { kind: 'group', groupId: FAKE_GROUP_ID },
    entries: [FAKE_QUEUE_GROUP_STORY, UI_REQUEST_STORY, FAKE_QUEUE_NOT_READY],
  },
  {
    scope: { kind: 'overseer' },
    entries: [FAKE_QUEUE_NEXT, BACKEND_REQUEST_STORY, FAKE_QUEUE_GROUP_STORY],
  },
]

/** What the picker reads of each piece of work, by its queue key; work not named here is ready, or done when its story is. */
export const FAKE_QUEUE_STATES: Readonly<Record<string, WorkQueueEntryState>> = {
  [fakeWorkKey(FAKE_QUEUE_NEXT)]: { ready: true },
  [fakeWorkKey(FAKE_QUEUE_BLOCKED)]: { waitingOn: [EMPTY_STORY.title] },
  [fakeWorkKey(FAKE_QUEUE_NOT_READY)]: { ready: false },
  [fakeWorkKey(story(FAKE_PROJECT_ID, STORY.id))]: { running: true },
  [fakeWorkKey(FAKE_QUEUE_GROUP_STORY)]: { ready: true },
  [fakeWorkKey(UI_REQUEST_STORY)]: { waitingOn: [STORY.title] },
  [fakeWorkKey(BACKEND_REQUEST_STORY)]: { waitingOn: [EMPTY_STORY.title] },
}

/**
 * The run cap across the Overseer, seven of ten runs working, none waiting.
 * Settled as soon as `GET /api/v1/process-runs/slots` answers — see fixtures/SETTLED.md.
 * The supervisor queue reads this snapshot; a process-run page's own slot states do not.
 */
export const FAKE_RUN_SLOTS: GetProcessRunSlotsResponse = {
  cap: 10,
  working: 7,
  waiting: [],
  planningWaiting: [],
}
