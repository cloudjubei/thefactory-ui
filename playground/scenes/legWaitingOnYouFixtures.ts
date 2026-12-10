import type {
  ProcessGroupLeg,
  ProcessGroupRun,
  ProcessRun,
  ProcessRunTotals,
} from 'thefactory-tools/types'

/** The scene's clock: every duration is read against it. */
export const LEG_WAITING_NOW = Date.parse('2026-12-05T16:00:00Z')

const MIN = 60_000
const HOUR = 60 * MIN

const totals = (workMs: number, ticking: boolean): ProcessRunTotals => ({
  costUsd: 1.84,
  workMs,
  time: {
    thinkingMs: workMs / 2,
    toolMs: workMs / 2,
    systemMs: 0,
    otherMs: 0,
    runningMs: workMs,
    waitingMs: 0,
    tools: [],
  },
  ticking,
  at: LEG_WAITING_NOW,
  steps: {},
})

const leg = (over: Partial<ProcessGroupLeg> & Pick<ProcessGroupLeg, 'id'>): ProcessGroupLeg => ({
  projectId: over.id,
  storyId: `story-${over.id}`,
  title: 'ABC-859 Not yet holding screen',
  dependsOn: [],
  status: 'running',
  runId: `run-${over.id}`,
  ...over,
})

/** A group run with its backend leg parked for the person 13 hours ago after 5 minutes of work, its UI leg still working. */
export const LEG_WAITING_GROUP: ProcessGroupRun = {
  id: 'group-run-abc-859',
  groupId: 'factory',
  title: 'ABC-859 Not yet holding screen',
  status: 'running',
  buildMode: 'merge-first',
  legs: [leg({ id: 'shop-api', status: 'needs-you' }), leg({ id: 'shop-web', status: 'running' })],
  startedAt: LEG_WAITING_NOW - 14 * HOUR,
  updatedAt: LEG_WAITING_NOW,
  totals: {
    costUsd: 3.1,
    workMs: 47 * MIN,
    elapsedMs: 14 * HOUR,
    time: {
      thinkingMs: 0,
      toolMs: 0,
      systemMs: 0,
      otherMs: 0,
      runningMs: 47 * MIN,
      waitingMs: 13 * HOUR,
      tools: [],
    },
    ticking: true,
    at: LEG_WAITING_NOW,
    legs: {
      'shop-api': totals(5 * MIN, false),
      'shop-web': totals(42 * MIN, true),
    },
  },
}

/** The parked leg's run as its row reads it: stopped for the person, by when. */
export const LEG_WAITING_RUNS: Record<string, Pick<ProcessRun, 'status' | 'park'>> = {
  'run-shop-api': {
    status: 'parked',
    park: {
      reason: 'step-failed',
      stepId: 'checks',
      message: 'Checks failed twice on Verify',
      parkedAt: LEG_WAITING_NOW - 13 * HOUR - 12 * MIN,
    },
  },
  'run-shop-web': { status: 'running' },
}

/** The same group a minute after the leg stopped: the wait reads in minutes. */
export const LEG_JUST_PARKED_RUNS: Record<string, Pick<ProcessRun, 'status' | 'park'>> = {
  ...LEG_WAITING_RUNS,
  'run-shop-api': {
    status: 'parked',
    park: {
      reason: 'step-failed',
      stepId: 'checks',
      message: 'Checks failed twice on Verify',
      parkedAt: LEG_WAITING_NOW - 4 * MIN,
    },
  },
}
