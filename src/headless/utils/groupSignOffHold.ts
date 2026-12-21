import type { ProcessGroupRun, ProcessRun } from 'thefactory-tools/types'
import { isProcessGroupLegHeld, isProcessGroupLegIndependent } from 'thefactory-tools/utils'

import { GROUP_BUILD_MODE_INPUT_KEY } from './groupSignOffConstants'

/**
 * Whether a run is a leg held at its sign-off for its group's one decision: its
 * own stop asks nothing of anyone. With its group at hand, an independent leg
 * (`isProcessGroupLegIndependent`) is signed off on its own run instead; without
 * it, a leg reads as held. Pure.
 */
export function isHeldForGroupSignOff(
  run: Pick<ProcessRun, 'input' | 'status' | 'park' | 'plan' | 'groupLegId'>,
  group?: Pick<ProcessGroupRun, 'legs'>,
): boolean {
  if (run.input?.[GROUP_BUILD_MODE_INPUT_KEY] !== 'on-branch' || !isProcessGroupLegHeld(run)) {
    return false
  }
  return !(group && run.groupLegId && isProcessGroupLegIndependent(group, run.groupLegId))
}
