import type { ProcessGroupRun, ProcessRun } from 'thefactory-tools/types'

import { PROCESS_GROUP_PARENT_COPY } from './processGroupParentConstants'
import type { ProcessGroupParentLink } from './processGroupParentTypes'

/**
 * The link from a group run back to the group's run whose step it carries
 * out — named by that run's title and step once read — or `undefined` for a
 * group run started on its own. Pure.
 */
export function processGroupParentLink(
  group: Pick<ProcessGroupRun, 'groupId' | 'parentRunId' | 'parentStepId'>,
  parent: Pick<ProcessRun, 'title' | 'plan'> | undefined,
): ProcessGroupParentLink | undefined {
  if (!group.parentRunId) return undefined
  const step = parent?.plan.steps.find((s) => s.id === group.parentStepId)
  return {
    runId: group.parentRunId,
    groupId: group.groupId,
    label: PROCESS_GROUP_PARENT_COPY.label(parent?.title, step?.name),
  }
}
