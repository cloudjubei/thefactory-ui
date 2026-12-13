/** Why the real backend refuses a queue, supervisor or stops request, word for word. */
export const FAKE_WORK_QUEUE_REFUSED = {
  noSupervisorAction: (id: string): string => `No supervisor action ${id} in this scope.`,
  notUndoable: 'Only an answer full auto gave, and not undone yet, can be undone.',
  removedSupervisorField: (field: string): string =>
    `\`${field}\` is no longer taken: the supervisor runs by rules alone, and a run's manager has its own model and fallback.`,
  projectNotFound: (projectId: string): string => `Project ${projectId} not found.`,
  groupNotFound: (groupId: string): string => `Group ${groupId} not found.`,
  notProjectStory: (projectId: string, named: string): string =>
    `The queue of ${projectId} takes only its own stories, not one of ${named}.`,
  projectNoGroupStory: (projectId: string): string =>
    `The queue of ${projectId} takes only its stories; a group story goes in its group's queue.`,
  notInGroup: (groupId: string, named: string): string =>
    `The queue of group ${groupId} takes its own group stories and its projects' stories, not work of ${named}.`,
  storyNotFound: (projectId: string, storyId: string): string =>
    `${projectId} has no story ${storyId}.`,
  groupStoryNotFound: (groupId: string, groupStoryId: string): string =>
    `Group ${groupId} has no group story ${groupStoryId}.`,
  stopsIdRequired: '`id` names the project or group whose stops to show.',
  noEntry: 'The request names no queue entry.',
  noIndex: '`index` is required: the place to move the work to, 0 first.',
  noRun: (runId: string): string => `No fake run '${runId}'.`,
  duplicate: (key: string): string => `${key} is already in the queue.`,
} as const

/** The fields a supervisor's switch no longer takes, refused as the host refuses them. */
export const FAKE_SUPERVISOR_REMOVED_FIELDS: readonly string[] = [
  'agent',
  'agentModel',
  'fallbackModel',
]
