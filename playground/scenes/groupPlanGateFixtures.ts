import type { StoryPlanView } from 'thefactory-tools/types'
import type { GroupPlanView } from 'thefactory-ui/headless'

import { PLAN_DRAFTING, PLAN_READY, PLAN_REVISING } from './planGateFixtures'

const AT_GATE = {
  parkedAt: 7,
  reason: 'gate',
  stepId: 'plan-gate',
  message: 'Approve the plan to start.',
}
const APPLY_FAILED = {
  parkedAt: 7,
  reason: 'step-failed',
  stepId: 'apply-plan',
  message: 'The plan could not be applied: the story changed while it was planned.',
}

const API_PLAN: StoryPlanView = {
  ...PLAN_READY.view,
  storyId: 'story-dark-mode-api',
  runId: 'run-plan-dark-mode-api',
  spec: [{ field: 'plan', before: undefined, after: '1. Store the theme per account.' }],
  features: [
    { id: 'f-pref', title: 'Theme preference on the account', mark: 'new', changed: [] },
    {
      id: 'f-sync',
      title: 'Theme follows the account',
      mark: 'changed',
      changed: ['acceptance'],
    },
  ],
  questions: [
    {
      id: 'q-default',
      question: 'What should a new account start with?',
      answers: ['Follow the phone', 'Light'],
    },
  ],
}

const appLeg = {
  legId: 'leg-app',
  projectId: 'overseer-web',
  storyId: PLAN_READY.view.storyId,
  title: 'Dark mode for the app',
  runId: PLAN_READY.view.runId,
}

const apiLeg = {
  legId: 'leg-api',
  projectId: 'backend',
  storyId: API_PLAN.storyId,
  title: 'Dark mode: keep the choice per account',
  runId: API_PLAN.runId,
}

type Leg = GroupPlanView['legs'][number]

/** Each story's standing, read from its planning run's status as the host reads it. */
const standingOf = (status: string): Leg['standing'] =>
  status === 'succeeded'
    ? 'approved'
    : status === 'cancelled' || status === 'failed'
      ? 'rejected'
      : 'waiting'

const group = (
  legs: Array<Omit<Leg, 'standing'> & Partial<Pick<Leg, 'standing'>>>,
): GroupPlanView => ({
  groupRunId: 'group-run-dark-mode',
  groupId: 'factory',
  title: 'Dark mode',
  legs: legs.map((l) => ({ ...l, standing: l.standing ?? standingOf(l.status) })),
})

export const GROUP_PROJECT_NAMES = { 'overseer-web': 'Overseer web', backend: 'Backend' }

/** One story at its gate, the other still planned. */
export const GROUP_PLANNING = group([
  { ...appLeg, status: 'parked', park: AT_GATE, plan: PLAN_READY.view },
  { ...apiLeg, status: 'running', plan: { ...PLAN_DRAFTING.view, ...API_PLAN, questions: [] } },
])

/** Both stories, in two projects, waiting at the one gate. */
export const GROUP_READY = group([
  { ...appLeg, status: 'parked', park: AT_GATE, plan: PLAN_READY.view },
  { ...apiLeg, status: 'parked', park: AT_GATE, plan: API_PLAN },
])

/** One story's plan approved already, with nothing left to answer; the other still at its gate. */
export const GROUP_PART_APPROVED = group([
  { ...appLeg, status: 'succeeded', plan: { ...PLAN_READY.view, questions: [] } },
  { ...apiLeg, status: 'parked', park: AT_GATE, plan: API_PLAN },
])

/** Sent back with a note: every planner works it in. */
export const GROUP_REVISING = group([
  { ...appLeg, status: 'running', plan: PLAN_REVISING.view },
  {
    ...apiLeg,
    status: 'running',
    plan: { ...API_PLAN, changeRequests: PLAN_REVISING.view.changeRequests },
  },
])

/** Every plan applied: the group's implementation starts. */
export const GROUP_APPROVED = group([
  { ...appLeg, status: 'succeeded' },
  { ...apiLeg, status: 'succeeded' },
])

/** One story's plan could not be applied: nothing has started. */
export const GROUP_APPLY_FAILED = group([
  { ...appLeg, status: 'succeeded' },
  { ...apiLeg, status: 'parked', park: APPLY_FAILED, plan: API_PLAN },
])

/** Rejected: every story stays as it was, and its group run ended — the plan can be closed for good. */
export const GROUP_REJECTED: GroupPlanView = {
  ...group([
    { ...appLeg, status: 'cancelled' },
    { ...apiLeg, status: 'cancelled' },
  ]),
  ended: true,
}

/** The group run stopped while its plan was decided: nothing of the plan went ahead. */
export const GROUP_STOPPED: GroupPlanView = {
  ...group([
    { ...appLeg, status: 'parked', park: AT_GATE },
    { ...apiLeg, status: 'parked', park: AT_GATE },
  ]),
  ended: true,
}

const APPROVAL_AT = Date.UTC(2026, 11, 2, 9, 41)

/** Approved and released: the group's implementation runs, each story on its own run. */
export const GROUP_RELEASED: GroupPlanView = {
  ...group([
    { ...appLeg, status: 'succeeded', implementationRunId: 'run-build-dark-mode-app' },
    { ...apiLeg, status: 'succeeded', implementationRunId: 'run-build-dark-mode-api' },
  ]),
  approved: { at: APPROVAL_AT, decidedBy: 'person', decidedVia: 'web' },
}
