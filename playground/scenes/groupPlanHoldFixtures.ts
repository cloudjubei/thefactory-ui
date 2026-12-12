import type { GroupPlanView } from 'thefactory-ui/headless'
import { withGroupPlanApprovedRun } from 'thefactory-ui/headless'

import { PLAN_READY } from './planGateFixtures'

type Leg = GroupPlanView['legs'][number]

const AT_GATE = { reason: 'gate', stepId: 'plan-gate', message: 'Approve the plan to start.' }
const AT = Date.UTC(2026, 11, 12, 10, 5)

export const HOLD_PROJECT_NAMES = {
  backend: 'Backend',
  'overseer-web': 'Overseer web',
  'overseer-mobile': 'Overseer mobile',
  knowledge: 'Knowledge',
}

const plan = (storyId: string, runId: string) => ({
  ...PLAN_READY.view,
  storyId,
  runId,
  questions: [],
})

function leg(
  legId: string,
  projectId: string,
  title: string,
  standing: Leg['standing'],
  removesWith?: Leg['removesWith'],
): Leg {
  const runId = `run-plan-${legId}`
  const storyId = `story-${legId}`
  return {
    legId,
    projectId,
    storyId,
    title,
    runId,
    standing,
    ...(standing === 'waiting'
      ? { status: 'parked', park: AT_GATE, plan: plan(storyId, runId) }
      : { status: standing === 'approved' ? 'succeeded' : 'cancelled' }),
    ...(removesWith ? { removesWith } : {}),
  }
}

/** The web and phone stories need the account's choice; the guide needs nothing. */
const NEEDS_API = [
  { legId: 'web', because: 'api' },
  { legId: 'mobile', because: 'api' },
]

const API = (standing: Leg['standing']) =>
  leg('api', 'backend', 'Keep the theme per account', standing, NEEDS_API)
const WEB = (standing: Leg['standing']) =>
  leg('web', 'overseer-web', 'Dark mode for the app', standing)
const MOBILE = (standing: Leg['standing']) =>
  leg('mobile', 'overseer-mobile', 'Dark mode on the phone', standing)
const GUIDE = (standing: Leg['standing']) =>
  leg('guide', 'knowledge', 'A guide to dark mode', standing)

const group = (legs: Leg[], more: Partial<GroupPlanView> = {}): GroupPlanView => ({
  groupRunId: 'group-run-dark-mode-hold',
  groupId: 'factory',
  title: 'Dark mode everywhere',
  legs,
  ...more,
})

/** Every story waits at its gate, each with its own Reject. */
export const HOLD_WAITING = group(
  [API('waiting'), WEB('waiting'), MOBILE('waiting'), GUIDE('waiting')],
  { approvedToRun: [] },
)

/** The backend story's plan rejected: the group on hold, the web and guide plans approved, the phone's still at its gate. */
export const HOLD_ON_HOLD = group(
  [API('rejected'), WEB('approved'), MOBILE('waiting'), GUIDE('approved')],
  { held: true, approvedToRun: ['guide'] },
)

/** On hold with every other plan approved: no story left at its gate. */
export const HOLD_ALL_APPROVED = group(
  [API('rejected'), WEB('approved'), MOBILE('approved'), GUIDE('approved')],
  { held: true, approvedToRun: ['guide'] },
)

const removed = (
  from: Leg,
  reason: 'removed' | 'not-approved' | 'dependency-removed',
  because?: string,
) => ({
  legId: from.legId,
  projectId: from.projectId,
  storyId: from.storyId,
  title: from.title,
  planningRunId: from.runId,
  reason,
  ...(because ? { because } : {}),
  at: AT,
  decidedBy: 'person' as const,
  decidedVia: 'web' as const,
})

/**
 * The backend story removed, the web and phone stories with it; the guide's
 * plan was rejected too, so the group stays on hold.
 */
export const HOLD_REMOVED = group([GUIDE('rejected')], {
  held: true,
  approvedToRun: [],
  removedLegs: [
    removed(API('rejected'), 'removed'),
    removed(WEB('approved'), 'dependency-removed', 'api'),
    removed(MOBILE('waiting'), 'dependency-removed', 'api'),
  ],
})

/** The approved legs ran from on hold: the guide runs; the others left, the web story with the backend's. */
export const HOLD_RAN_APPROVED: GroupPlanView = {
  ...withGroupPlanApprovedRun(HOLD_ON_HOLD, AT, 'web'),
  approved: { at: AT, decidedBy: 'person', decidedVia: 'web' },
}

/** Why a refused action came back. */
export const HOLD_REFUSED = 'This group run has ended.'
