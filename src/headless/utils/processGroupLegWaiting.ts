import type { ProcessGroupLeg, ProcessRun } from 'thefactory-tools/types'

import { PROCESS_GROUP_LEG_WAITING_ON_YOU } from './processGroupLegWaitingConstants'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** How long something has waited, coarse: "25m" under an hour, "3h" under two days, "5d" beyond; never "0". Pure. */
export function formatWaitedFor(ms: number): string {
  if (ms < HOUR) return `${Math.max(1, Math.floor(ms / MINUTE))}m`
  if (ms < 2 * DAY) return `${Math.floor(ms / HOUR)}h`
  return `${Math.floor(ms / DAY)}d`
}

/**
 * How long a leg that needs the person has waited on them — "Waiting on you ·
 * 3h", from its run's park — shown beside its work time, which stops while it
 * is parked. `undefined` for any other leg, and until its run is read. Pure.
 */
export function processGroupLegWaitingOnYou(
  leg: Pick<ProcessGroupLeg, 'status'>,
  legRun:
    | (Pick<ProcessRun, 'status'> & { park?: Pick<NonNullable<ProcessRun['park']>, 'parkedAt'> })
    | undefined,
  now: number,
): string | undefined {
  if (leg.status !== 'needs-you' || legRun?.status !== 'parked' || !legRun.park) return undefined
  return PROCESS_GROUP_LEG_WAITING_ON_YOU(formatWaitedFor(now - legRun.park.parkedAt))
}
