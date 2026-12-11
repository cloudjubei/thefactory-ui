import type { ProcessManagerSettings, WorkQueueScope } from 'thefactory-tools/types'

import {
  getGroupManagerDefaults,
  getOverseerManagerDefaults,
  getProjectManagerDefaults,
} from './generated'

/** The manager settings a launch in the scope starts from: its own, the Overseer's, then the built-in ones. */
export async function readEffectiveManagerDefaults(
  scope: WorkQueueScope,
): Promise<ProcessManagerSettings> {
  const { data } =
    scope.kind === 'project'
      ? await getProjectManagerDefaults({
          path: { projectId: scope.projectId },
          throwOnError: true,
        })
      : scope.kind === 'group'
        ? await getGroupManagerDefaults({ path: { groupId: scope.groupId }, throwOnError: true })
        : await getOverseerManagerDefaults({ throwOnError: true })
  return data.effective as ProcessManagerSettings
}
