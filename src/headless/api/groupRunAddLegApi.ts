import type { ProcessGroupRun } from 'thefactory-tools/types'

import {
  addProcessGroupLeg,
  listStories,
  type AddProcessGroupLegData,
  type Story,
} from './generated'

/** A project's stories, to pick the new leg's from. */
export async function readProjectStories(projectId: string): Promise<Story[]> {
  const { data } = await listStories({ path: { projectId }, throwOnError: true })
  return data
}

/** Add a repo to a group run still going: on a story it has, or on one the backend starts from the group story in the same call. */
export async function addGroupRunLeg(
  groupRunId: string,
  body: AddProcessGroupLegData['body'],
): Promise<ProcessGroupRun> {
  const { data } = await addProcessGroupLeg({ path: { groupRunId }, body, throwOnError: true })
  return data as unknown as ProcessGroupRun
}
