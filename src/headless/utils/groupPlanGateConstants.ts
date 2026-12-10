import type { GroupPlanPhase } from './groupPlanGateTypes'

export const GROUP_PLAN_PHASE_LINES: Record<GroupPlanPhase, string> = {
  planning: 'Planning: every story of the group is being planned.',
  revising: 'Revising: the planners are changing the plans as you asked.',
  ready: 'Plan ready: approve it to start the whole group’s implementation.',
  approved: 'Plan approved: the group’s implementation is starting.',
  rejected: 'Plan rejected: every story stays as it was.',
  stopped: 'Planning stopped: every story stays as it was.',
  'apply-failed':
    'A story’s plan could not be applied, so nothing has started. Answer it on its run: try again, or start without the plan.',
}

export const GROUP_PLAN_COPY = {
  title: 'The group’s plan',
  openRun: 'Open the planning run',
  openGroupRun: 'Open the group run',
  decideFailed: 'The decision did not go through. Try again.',
  readFailed: 'The group’s plan could not be read.',
  dismiss: 'Dismiss',
} as const
