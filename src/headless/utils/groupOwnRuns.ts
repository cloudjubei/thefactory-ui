import type { ProcessRun } from 'thefactory-tools/types'

import type { ProcessRunListRequest } from './processRunListQuery'

/**
 * What a group's Processes tab reads beside its group runs: the runs the group
 * owns itself, such as a ticket's colleague review or a run started for the
 * group as a whole. Pure.
 */
export function groupOwnRunListRequest(groupId: string): ProcessRunListRequest {
  return { scope: { kind: 'group', groupId, projectIds: [] }, filter: {} }
}

/** The group's own runs, without a group run's legs: those open from their group run. Pure. */
export function groupOwnRuns<T extends Pick<ProcessRun, 'groupRunId'>>(runs: readonly T[]): T[] {
  return runs.filter((run) => !run.groupRunId)
}
