import type { ProcessGroupLeg, ProcessGroupRun } from 'thefactory-tools/types'

const NOW = Date.parse('2026-12-06T09:00:00Z')

const leg = (over: Partial<ProcessGroupLeg> & Pick<ProcessGroupLeg, 'id'>): ProcessGroupLeg => ({
  projectId: over.id,
  storyId: `story-${over.id}`,
  title: 'Stories stay current',
  dependsOn: [],
  status: 'integrated',
  runId: `run-${over.id}`,
  ...over,
})

const HELD = {
  at: NOW - 3 * 60_000,
  label: 'its cause',
  why: 'The merged result fails in knowledgeMapService, which this leg’s change does not touch: the same break is on main, so it waits for main to move.',
}

const run = (until?: number): ProcessGroupRun => ({
  id: 'group-run-stories-current',
  groupId: 'factory',
  title: 'Stories and follow-ups stay current',
  status: 'parked',
  legs: [
    leg({ id: 'thefactory-tools' }),
    leg({
      id: 'thefactory-backend',
      dependsOn: ['thefactory-tools'],
      status: 'integration-failed',
    }),
  ],
  park: {
    reason: 'integration-failed',
    legId: 'thefactory-backend',
    message:
      'thefactory-backend’s merged result does not build: 2 type errors in src/services/knowledgeMapService.ts.',
    parkedAt: NOW - 5 * 60_000,
    hold: { ...HELD, ...(until !== undefined ? { until } : {}) },
  },
  startedAt: NOW - 90 * 60_000,
  updatedAt: NOW,
})

/** The group stop the manager holds on its cause, and the same stop once its hold gave up and it is the person's. */
export const GROUP_STOP_HELD_STATES = {
  held: run(),
  'gave-up': run(NOW - 60_000),
} as const

export type GroupStopHeldStateId = keyof typeof GROUP_STOP_HELD_STATES
