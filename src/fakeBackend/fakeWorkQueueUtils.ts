import type { WorkQueueEntry, WorkQueueScope } from 'thefactory-tools/types'

import type { WorkQueueCandidate, WorkQueueEntryState } from '../headless/api/generated/types.gen'
import { fakeWorkKey } from './fakeQueueEntryUtils'
import { FAKE_WORK_QUEUE_REFUSED } from './fakeWorkQueueConstants'
import { FAKE_GROUP_STORIES } from './fixtures/account'
import { FAKE_GROUPS, FAKE_PROJECTS } from './fixtures/projects'
import { FAKE_STORIES_BY_PROJECT } from './fixtures/stories'
import { FAKE_QUEUE_STATES } from './fixtures/workQueue'

/** A piece of work the fake holds: its title, the project or group it is in, and its state. */
export interface FakeWork {
  title: string
  where: string
  state: WorkQueueEntryState
}

/** One key per scope, to hold its queue or supervisor by. Pure. */
export function fakeScopeKey(scope: WorkQueueScope): string {
  return scope.kind === 'project'
    ? `project:${scope.projectId}`
    : scope.kind === 'group'
      ? `group:${scope.groupId}`
      : 'overseer'
}

/** Why the scope is not there, as the real backend says it; `undefined` when it is. Pure. */
export function fakeScopeMissing(scope: WorkQueueScope): string | undefined {
  if (scope.kind === 'project') {
    return FAKE_PROJECTS.some((p) => p.id === scope.projectId)
      ? undefined
      : FAKE_WORK_QUEUE_REFUSED.projectNotFound(scope.projectId)
  }
  if (scope.kind === 'group') {
    return FAKE_GROUPS.some((g) => g.id === scope.groupId)
      ? undefined
      : FAKE_WORK_QUEUE_REFUSED.groupNotFound(scope.groupId)
  }
  return undefined
}

/** The projects a scope's work comes from: one, a group's, or every one. Pure. */
export function fakeScopeProjectIds(scope: WorkQueueScope): string[] {
  if (scope.kind === 'project') return [scope.projectId]
  if (scope.kind === 'group') {
    return [...(FAKE_GROUPS.find((g) => g.id === scope.groupId)?.projects ?? [])]
  }
  return FAKE_PROJECTS.map((p) => p.id)
}

/** Why the scope's queue cannot take `entry`, as the real backend says it; `undefined` when it can. Pure. */
export function fakeQueueEntryRefusal(
  scope: WorkQueueScope,
  entry: WorkQueueEntry,
): string | undefined {
  if (scope.kind === 'overseer') return undefined
  if (scope.kind === 'project') {
    if (entry.kind === 'groupStory') {
      return FAKE_WORK_QUEUE_REFUSED.projectNoGroupStory(scope.projectId)
    }
    return entry.projectId === scope.projectId
      ? undefined
      : FAKE_WORK_QUEUE_REFUSED.notProjectStory(scope.projectId, entry.projectId)
  }
  if (entry.kind === 'groupStory') {
    return entry.groupId === scope.groupId
      ? undefined
      : FAKE_WORK_QUEUE_REFUSED.notInGroup(scope.groupId, entry.groupId)
  }
  return fakeScopeProjectIds(scope).includes(entry.projectId)
    ? undefined
    : FAKE_WORK_QUEUE_REFUSED.notInGroup(scope.groupId, entry.projectId)
}

const titleOfProject = (projectId: string) =>
  FAKE_PROJECTS.find((p) => p.id === projectId)?.title ?? projectId

const titleOfGroup = (groupId: string) =>
  FAKE_GROUPS.find((g) => g.id === groupId)?.title ?? groupId

/** The work `entry` names, or `undefined` when the fixtures hold none. Pure. */
export function fakeWorkOf(entry: WorkQueueEntry): FakeWork | undefined {
  const seeded = FAKE_QUEUE_STATES[fakeWorkKey(entry)]
  if (entry.kind === 'story') {
    const story = (FAKE_STORIES_BY_PROJECT[entry.projectId] ?? []).find(
      (s) => s.id === entry.storyId,
    )
    if (!story) return undefined
    return {
      title: story.title,
      where: titleOfProject(entry.projectId),
      state: seeded ?? (story.status === 'done' ? { done: true } : { ready: true }),
    }
  }
  const groupStory = FAKE_GROUP_STORIES.find(
    (gs) => gs.groupId === entry.groupId && gs.id === entry.groupStoryId,
  )
  if (!groupStory) return undefined
  return {
    title: groupStory.title,
    where: titleOfGroup(entry.groupId),
    state: seeded ?? (groupStory.status === 'done' ? { done: true } : { ready: true }),
  }
}

/** Why `entry` names no work, as the real backend says it. Pure. */
export function fakeWorkNotFound(entry: WorkQueueEntry): string {
  return entry.kind === 'story'
    ? FAKE_WORK_QUEUE_REFUSED.storyNotFound(entry.projectId, entry.storyId)
    : FAKE_WORK_QUEUE_REFUSED.groupStoryNotFound(entry.groupId, entry.groupStoryId)
}

/** The unfinished work the scope's queue may take that it does not hold yet. Pure. */
export function fakeQueueCandidates(
  scope: WorkQueueScope,
  queued: readonly WorkQueueEntry[],
): WorkQueueCandidate[] {
  const taken = new Set(queued.map(fakeWorkKey))
  const stories = fakeScopeProjectIds(scope).flatMap((projectId) =>
    (FAKE_STORIES_BY_PROJECT[projectId] ?? [])
      .filter((story) => story.status !== 'done')
      .map(
        (story): WorkQueueCandidate => ({
          entry: { kind: 'story', projectId, storyId: story.id },
          title: story.title,
          where: titleOfProject(projectId),
        }),
      ),
  )
  const groupIds =
    scope.kind === 'overseer'
      ? FAKE_GROUPS.map((g) => g.id)
      : scope.kind === 'group'
        ? [scope.groupId]
        : []
  const groupStories = FAKE_GROUP_STORIES.filter(
    (gs) => groupIds.includes(gs.groupId) && gs.status !== 'done',
  ).map(
    (gs): WorkQueueCandidate => ({
      entry: { kind: 'groupStory', groupId: gs.groupId, groupStoryId: gs.id },
      title: gs.title,
      where: titleOfGroup(gs.groupId),
    }),
  )
  return [...stories, ...groupStories].filter((c) => !taken.has(fakeWorkKey(c.entry)))
}
