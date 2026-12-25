import type { ProcessGroupLeg } from 'thefactory-tools/types'
import {
  groupPlanLegsKnown,
  groupPlanOrderView,
  withGroupPlanApprovedRun,
  withGroupPlanLegRestored,
  type GroupPlanView,
} from 'thefactory-ui/headless'

import { PLAN_READY } from './planGateFixtures'

type Leg = GroupPlanView['legs'][number]

const AT_GATE = {
  parkedAt: 7,
  reason: 'gate',
  stepId: 'plan-gate',
  message: 'Approve the plan to start.',
}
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

const SIGN_IN = (standing: Leg['standing']) =>
  leg('sign-in', 'overseer-web', 'Dark mode on the sign-in page', standing)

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
 * plan was rejected too, so the group stays on hold with the approved sign-in story.
 */
export const HOLD_REMOVED = group([GUIDE('rejected'), SIGN_IN('approved')], {
  held: true,
  approvedToRun: ['sign-in'],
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

/** One story approved, one still at its gate, none rejected. */
export const HOLD_ONE_LEFT = group([WEB('approved'), GUIDE('waiting')], { approvedToRun: ['web'] })

/** One plan rejected, one story still at its gate: without that one, only a rejected story is left. */
export const HOLD_ENDS_REJECTED = group([GUIDE('rejected'), WEB('waiting')], {
  held: true,
  approvedToRun: [],
})

/** The same two stories, the rejected one keeping the group on hold until it is planned again. */
export const HOLD_KEPT_BY_REJECTED = group(
  [{ ...GUIDE('rejected'), holdsGroup: true }, WEB('waiting')],
  { held: true, approvedToRun: [] },
)

/** One story left in the group. */
export const HOLD_LAST = group([GUIDE('waiting')], { approvedToRun: [] })

const BEFORE_REMOVAL = group([API('waiting'), WEB('approved'), MOBILE('waiting'), GUIDE('waiting')])

/** The backend story removed with the ones that need it; it can come back, and they with it. */
export const HOLD_BRING_BACK = group([GUIDE('waiting')], {
  approvedToRun: [],
  removedLegs: [
    { ...removed(API('waiting'), 'removed'), restorable: true, restoresWith: ['web', 'mobile'] },
    removed(WEB('approved'), 'dependency-removed', 'api'),
    removed(MOBILE('waiting'), 'dependency-removed', 'api'),
  ],
})

/** Bring back pressed: every story is there again at once. */
export const HOLD_BRINGING_BACK = withGroupPlanLegRestored(
  HOLD_BRING_BACK,
  'api',
  groupPlanLegsKnown(BEFORE_REMOVAL),
)

const KEPT_WEB = {
  legId: 'web',
  projectId: 'overseer-web',
  storyId: 'story-web',
  title: 'Dark mode for the app, with its charts and printed pages',
  reason: 'open-run' as const,
  openRunId: 'run-dark-mode-web',
  removesWith: [{ legId: 'guide', because: 'web' }],
}
const KEPT_GUIDE = {
  legId: 'guide',
  projectId: 'knowledge',
  storyId: 'story-guide',
  title: 'A guide to dark mode',
  reason: 'planned' as const,
}
const KEPT_API = leg('api', 'backend', 'Keep the theme per account', 'waiting', [
  { legId: 'web', because: 'api' },
  { legId: 'guide', because: 'api' },
])

/** One story planned; one follows its open run, and one is already planned and needs that one. */
export const KEPT_OUT = group([KEPT_API], {
  approvedToRun: [],
  keptOutLegs: [KEPT_WEB, KEPT_GUIDE],
})

/** The already planned story removed on its own, with its way back. */
export const KEPT_OUT_REMOVED = group([{ ...KEPT_API, removesWith: [NEEDS_API[0]!] }], {
  approvedToRun: [],
  keptOutLegs: [{ ...KEPT_WEB, removesWith: undefined }],
  removedLegs: [
    {
      ...removed(GUIDE('waiting'), 'removed'),
      planningRunId: undefined,
      restorable: true,
    },
  ],
})

/** The run the group follows ended with its story not merged: it can be planned here. */
export const KEPT_OUT_RUN_OVER = group([KEPT_API], {
  approvedToRun: [],
  keptOutLegs: [{ ...KEPT_WEB, replannable: true }, KEPT_GUIDE],
})

/** Approved and released: the stories not planned again stay listed. */
export const KEPT_OUT_RELEASED: GroupPlanView = {
  ...KEPT_OUT,
  legs: [{ ...API('approved'), removesWith: undefined }],
  approved: { at: AT, decidedBy: 'person', decidedVia: 'web' },
}

const KEPT_ORDER: Pick<ProcessGroupLeg, 'id' | 'projectId' | 'dependsOn'>[] = [
  { id: 'api', projectId: 'backend', dependsOn: [] },
  { id: 'web', projectId: 'overseer-web', dependsOn: ['api'] },
  { id: 'guide', projectId: 'knowledge', dependsOn: ['web'] },
]

/** The order the stories still in the group run in. */
export const keptOutOrder = (view: GroupPlanView) => {
  const there = new Set([...view.legs, ...(view.keptOutLegs ?? [])].map((l) => l.legId))
  return groupPlanOrderView({ legs: KEPT_ORDER.filter((l) => there.has(l.id)) }, HOLD_PROJECT_NAMES)
}

/** Why a refused action came back. */
export const HOLD_REFUSED = 'This group run has ended.'
