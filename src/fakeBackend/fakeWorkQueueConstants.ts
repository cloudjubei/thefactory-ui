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

/** Why the real backend refuses a scope memory edit, word for word. */
export const FAKE_SCOPE_MEMORY_REFUSED = {
  conflict:
    'The scope memory changed since it was read: make the edit again on the memory as it is now.',
  notEdit: 'The edit is { version, entries }.',
  noVersion: '`version` is the version the edit was made against.',
  noEntries: '`entries` is the list of entries to keep.',
  notEntry: (i: number): string => `entries[${i}] is not an entry.`,
  kind: (i: number): string => `entries[${i}].kind is one of: decision, fault, watch.`,
  noText: (i: number): string => `entries[${i}].text is required.`,
  tooLong: (i: number, max: number): string =>
    `entries[${i}].text is longer than ${max} characters.`,
  tooMany: (max: number): string => `A scope keeps at most ${max} entries.`,
} as const

/** The most entries and the longest text a scope memory takes, as the backend bounds them. */
export const FAKE_SCOPE_MEMORY_BOUNDS = { entries: 40, text: 240 } as const

/** The kinds a scope memory entry is. */
export const FAKE_SCOPE_MEMORY_KINDS: readonly string[] = ['decision', 'fault', 'watch']
