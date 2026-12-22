import type { GetProcessRunSlotsResponse } from '../../src/headless/api/generated/types.gen'

/**
 * Settled screens. Nothing here waits on a clock: each state is the same on
 * the first paint, and only the control on the queued individual run changes
 * it, at the click.
 *
 * - individual-queued: status Parked, chip "7/10 · 2nd in line", headline
 *   "Waiting for a free run slot" with no parenthetical, panel closed.
 *   "Take this run out of the queue" switches to status Running, chip "8/10"
 *   with no place, headline "The run is working."
 * - individual-open: the same queue with the panel already open, this run
 *   highlighted, planning waits in their own section. The same control clears
 *   the place and updates the count.
 * - over-cap: chip "11/10", unclamped, panel open.
 * - planning: chip "4/10 · planning, next in line", planning section open.
 * - empty: chip "3/10", "No runs are waiting for a slot."
 * - loading: chip "Run slots" with no count, "Reading run slots…"
 * - error: chip "Run slots" with no count, "The run slots could not be read."
 * - group-queued: status Parked, chip "2/10 · 2nd in line", headline without
 *   the parenthetical, panel open and this group run highlighted.
 */

export const RUN_SLOTS_RUN_ID = 'run-slots-individual'
export const RUN_SLOTS_GROUP_ID = 'run-slots-group'

type Row = GetProcessRunSlotsResponse['waiting'][number]

const project = (
  runId: string,
  position: number,
  title: string,
  projectId = 'thefactory-ui',
): Row => ({
  runId,
  scope: { kind: 'project', projectId },
  projectId,
  title,
  position,
})

const groupRow = (runId: string, position: number, title: string, groupId: string): Row => ({
  runId,
  scope: { kind: 'group', groupId },
  title,
  position,
})

export const INDIVIDUAL_QUEUED_HEADLINE =
  'Waiting for a free run slot (7 of 10 runs working, number 2 in line)'

export const INDIVIDUAL_QUEUED_SLOTS: GetProcessRunSlotsResponse = {
  cap: 10,
  working: 7,
  waiting: [
    project('run-ahead', 1, 'Land the notes'),
    project(RUN_SLOTS_RUN_ID, 2, 'Inspect the live run-slot queue'),
    project('run-behind', 3, 'Refresh the header'),
  ],
  planningWaiting: [project('run-planning', 1, 'Plan the queue view', 'thefactory-backend')],
}

/** This run has left the line and taken a slot. The count moves; the place is gone. */
export const INDIVIDUAL_LEFT_SLOTS: GetProcessRunSlotsResponse = {
  cap: 10,
  working: 8,
  waiting: [
    project('run-ahead', 1, 'Land the notes'),
    project('run-behind', 2, 'Refresh the header'),
  ],
  planningWaiting: INDIVIDUAL_QUEUED_SLOTS.planningWaiting,
}

export const OVER_CAP_SLOTS: GetProcessRunSlotsResponse = {
  cap: 10,
  working: 11,
  waiting: [project(RUN_SLOTS_RUN_ID, 1, 'Inspect the live run-slot queue')],
  planningWaiting: [],
}

export const PLANNING_SLOTS: GetProcessRunSlotsResponse = {
  cap: 10,
  working: 4,
  waiting: [project('run-ahead', 2, 'Land the notes')],
  planningWaiting: [project(RUN_SLOTS_RUN_ID, 1, 'Inspect the live run-slot queue')],
}

export const EMPTY_SLOTS: GetProcessRunSlotsResponse = {
  cap: 10,
  working: 3,
  waiting: [],
  planningWaiting: [],
}

export const GROUP_QUEUED_HEADLINE =
  'Waiting for a free run slot (2 of 10 runs working, number 2 in line)'

export const GROUP_QUEUED_SLOTS: GetProcessRunSlotsResponse = {
  cap: 10,
  working: 2,
  waiting: [
    groupRow('run-other', 1, 'Other group run', 'other'),
    groupRow(RUN_SLOTS_GROUP_ID, 2, 'Renewal reminders', 'shop'),
  ],
  planningWaiting: [groupRow('run-planning', 1, 'Plan the group', 'shop')],
}

export const RUN_SLOTS_STATE_IDS = [
  'individual-queued',
  'individual-open',
  'over-cap',
  'planning',
  'empty',
  'loading',
  'error',
  'group-queued',
] as const

export type RunSlotsStateId = (typeof RUN_SLOTS_STATE_IDS)[number]

export const RUN_SLOTS_STATE_COPY: Record<RunSlotsStateId, { title: string; description: string }> =
  {
    'individual-queued': {
      title: 'Individual run queued',
      description:
        'The chip shows the place beside the status. The headline has no slot parenthetical. Open the chip, then take the run out of the queue.',
    },
    'individual-open': {
      title: 'Individual run, queue open',
      description:
        'The panel is open, this run is highlighted, and planning waits are in their own section. The control takes the run out of the queue.',
    },
    'over-cap': {
      title: 'Over the cap',
      description: 'Working is 11 of a cap of 10. The count is not clamped.',
    },
    planning: {
      title: 'Waiting to plan',
      description: 'This run’s place is labelled as planning, in its own section.',
    },
    empty: {
      title: 'Nothing waiting',
      description: 'Both lines are empty. The chip is the working count.',
    },
    loading: {
      title: 'Loading',
      description: 'The first read has not settled. There is no count.',
    },
    error: {
      title: 'Could not be read',
      description: 'The first read failed. There is no invented count.',
    },
    'group-queued': {
      title: 'Group run queued',
      description: 'A group run’s chip shows its place. The panel highlights that group run.',
    },
  }
