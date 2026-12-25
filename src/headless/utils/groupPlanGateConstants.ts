import type {
  GroupPlanAction,
  GroupPlanKeptOutReason,
  GroupPlanLegStanding,
  GroupPlanPhase,
} from './groupPlanGateTypes'

export const GROUP_PLAN_PHASE_LINES: Record<GroupPlanPhase, string> = {
  planning: 'Planning: the group’s stories that need a plan are being planned.',
  revising: 'Revising: the planners are changing the plans as you asked.',
  ready: 'Plan ready: approve it to start the whole group’s implementation.',
  approved: 'Plan approved: the group’s implementation is starting.',
  rejected: 'Plan rejected: every story stays as it was.',
  stopped: 'Planning stopped: every story stays as it was.',
  held: 'On hold: a story’s plan was rejected. Replan or remove it, or run the approved legs.',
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
  actionFailed: 'That did not go through. Try again.',
  removed: 'Removed',
  keptOut: 'Not planned again',
  openItsRun: 'Open its run',
} as const

/** A story's standing in a word, once decided; a story still waiting shows none. */
export const GROUP_PLAN_STANDING_LABELS: Record<GroupPlanLegStanding, string | undefined> = {
  approved: 'Approved',
  rejected: 'Rejected',
  waiting: undefined,
}

/** Each action's button. */
export const GROUP_PLAN_ACTION_LABELS: Record<GroupPlanAction, string> = {
  reject: 'Reject',
  replan: 'Replan',
  remove: 'Remove',
  restore: 'Bring back',
  'run-approved': 'Run approved legs',
}

/** What each action asks before it goes. */
export const GROUP_PLAN_CONFIRM_COPY = {
  reject: {
    question: (title: string) =>
      `Reject the plan for “${title}”? The group waits until you replan or remove it.`,
    questionEnds: (title: string) => `Reject the plan for “${title}”?`,
    ends: 'Every story’s plan is then rejected, so the group ends.',
    confirm: 'Reject',
    cancel: 'Keep it',
  },
  remove: {
    question: {
      rejected: (title: string) => `Remove “${title}” from the group?`,
      waiting: (title: string) =>
        `Remove “${title}” from the group? Its planning stops and its plan is not applied.`,
      approved: (title: string) =>
        `Remove “${title}” from the group? Its approved plan stays on the story, but it will not run with the group.`,
      'open-run': (title: string) =>
        `Remove “${title}” from the group? Its run stays open, but the group no longer follows it.`,
      'run-over': (title: string) =>
        `Remove “${title}” from the group? Its run is over, and its story stays as it is.`,
      planned: (title: string) =>
        `Remove “${title}” from the group? Its plan stays on the story, but it will not run with the group.`,
    },
    leavesWith: 'Also removed, as they need it',
    starts: 'Start',
    waitsOn: 'The group still waits on the plan for',
    ends: 'No story is left, so the group ends.',
    endsRejected: 'Only rejected stories are left, so the group ends.',
    confirm: 'Remove',
    cancel: 'Keep it',
  },
  runApproved: {
    question: 'Run the approved legs now?',
    starts: 'Start',
    leaves: 'Removed',
    confirm: 'Run approved legs',
    cancel: 'Not yet',
  },
} as const

/** Why the group does not plan a story, in a few words. */
export const GROUP_PLAN_KEPT_OUT_LINES: Record<GroupPlanKeptOutReason | 'run-over', string> = {
  'open-run': 'Has a run open: the group follows it',
  planned: 'Already planned: the group builds its plan',
  'run-over': 'Its run is over and its story is not merged',
}

/** Why a story left the group, in a few words; one that left with another names it. */
export const GROUP_PLAN_REMOVED_LINES = {
  removed: 'Removed',
  'not-approved': 'Removed: not approved',
  'dependency-removed': (title: string) => `Removed with “${title}”, which it needs`,
} as const
