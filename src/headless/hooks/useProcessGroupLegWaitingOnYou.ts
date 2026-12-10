import type { ProcessGroupLeg, ProcessRun } from 'thefactory-tools/types'

import { processGroupLegWaitingOnYou } from '../utils/processGroupLegWaiting'
import { PROCESS_PARKED_TICK_MS } from '../utils/processManagerViewConstants'
import { useDurationTimer } from './useDurationTimer'

/**
 * {@link processGroupLegWaitingOnYou} on a clock of its own that keeps
 * counting, coarsely, while the leg waits on the person, so the label moves
 * even when no leg works and the group's work clock has stopped. Reads the
 * later of that clock and the group's `now`.
 */
export function useProcessGroupLegWaitingOnYou(
  leg: Pick<ProcessGroupLeg, 'status'>,
  run:
    | (Pick<ProcessRun, 'status'> & { park?: Pick<NonNullable<ProcessRun['park']>, 'parkedAt'> })
    | undefined,
  now: number,
): string | undefined {
  const waiting = leg.status === 'needs-you' && run?.status === 'parked'
  const waitedNow = useDurationTimer(waiting, PROCESS_PARKED_TICK_MS)
  return processGroupLegWaitingOnYou(leg, run, Math.max(now, waitedNow))
}
