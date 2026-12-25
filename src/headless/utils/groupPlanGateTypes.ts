import type {
  ProcessDecisionClient,
  ProcessGroupNewProjectPublishing,
  ProcessGroupRun,
  ProjectPublishing,
} from 'thefactory-tools/types'

import type { GetProcessGroupPlanResponse } from '../api/generated/types.gen'

import type { PlanGateFeatureView } from './planGateChangesTypes'
import type { GroupStops } from './stopKeyTypes'
import type { StoryPlanGateView, StoryPlanRunPhase } from './storyPlanGateTypes'

/** A group run whose stories are being planned, as the host reads it. */
export type GroupPlanView = GetProcessGroupPlanResponse

/**
 * Where a group's plan stands: as a story's, stopped because a story's plan
 * could not be applied, or on hold because a story's plan was rejected.
 */
export type GroupPlanPhase = StoryPlanRunPhase | 'apply-failed' | 'held'

/** One story of the group's plan, as the host reads it. */
export type GroupPlanLegView = GroupPlanView['legs'][number]

/** A story that left the group while its plan was on hold, as the host reads it. */
export type GroupPlanRemovedLegView = NonNullable<GroupPlanView['removedLegs']>[number]

/** A story the group does not plan, as the host reads it: already planned, or its open run followed. */
export type GroupPlanKeptOutLegView = NonNullable<GroupPlanView['keptOutLegs']>[number]

/** Why the group does not plan a story. */
export type GroupPlanKeptOutReason = GroupPlanKeptOutLegView['reason']

/** Each story of the group as it was last read in it, by its leg: planned by the group, or not. */
export type GroupPlanLegsKnown = ReadonlyMap<
  string,
  { leg: GroupPlanLegView } | { keptOut: GroupPlanKeptOutLegView }
>

/** Where one story's plan stands in its group: approved, rejected, or still waiting. */
export type GroupPlanLegStanding = GroupPlanLegView['standing']

/** A decision on the group's plans as it is sent: on every story at its gate, or on the one named. */
export type GroupPlanDecisionSent = {
  choice: 'approve' | 'request-changes' | 'reject'
  note: string | undefined
  legId?: string
  decidedVia: ProcessDecisionClient
  newProjects: readonly ProcessGroupNewProjectPublishing[]
  /** The plan gates the person saw. */
  stops: GroupStops
}

/** What the person can do to one story of the group's plan. */
export type GroupPlanLegAction = 'reject' | 'replan' | 'remove' | 'restore'

/** What the person can do at the group's plan gate besides its group-wide answers. */
export type GroupPlanAction = GroupPlanLegAction | 'run-approved'

/** The action on its way: on one story, or on the group. */
export type GroupPlanActing = { action: GroupPlanAction; legId?: string }

/** What the person is asked before an action goes: a question, the stories it names, and its two buttons. */
export type GroupPlanConfirmView = {
  question: string
  /** Each group of stories the action names, under its label. */
  lists: Array<{ label: string; names: string[] }>
  /** What else it brings, in a line. */
  note?: string
  confirm: string
  cancel: string
}

/** One action button, on a story or on the gate. */
export type GroupPlanActionView = {
  action: GroupPlanAction
  label: string
  /** It is the action on its way. */
  pending: boolean
  /** An action is on its way: pressing sends nothing. */
  disabled: boolean
  /** Asked first, with this; goes at once when absent. */
  confirm?: GroupPlanConfirmView
}

/** A story that left the group, as the gate lists it: why, in a few words. */
export type GroupPlanRemovedRow = {
  legId: string
  projectName: string
  title: string
  reason: GroupPlanRemovedLegView['reason']
  line: string
  /** Bring back, where the host can bring it back; none on one that comes back with another. */
  actions: GroupPlanActionView[]
}

/** A story the group does not plan, as the gate lists it: why, the run the group follows, and what the person can do. */
export type GroupPlanKeptOutRow = {
  legId: string
  projectName: string
  title: string
  reason: GroupPlanKeptOutReason
  line: string
  openRun?: { runId: string; projectId: string }
  /** Remove while the plan is decided, and Replan once the run it follows is over. */
  actions: GroupPlanActionView[]
}

/** One story of the group's plan, as its gate lists it. */
export type GroupPlanLegRow = {
  /** The plan it stands at ({@link groupPlanLegStopKey}): a question asked of it ends with it. */
  stop: string
  legId: string
  projectId: string
  projectName: string
  storyId: string
  title: string
  runId: string
  /** Where its plan stands in the group. */
  standing: GroupPlanLegStanding
  /** Its standing in a word, shown once it was decided; absent while it waits. */
  standingLabel?: string
  /** Remove while the plan is decided, with Reject at its gate and Replan once rejected. */
  actions: GroupPlanActionView[]
  /** The story's plan as the gate shows it; absent once applied or discarded. */
  view?: StoryPlanGateView
  /** Each feature the plan adds or changes, field by field; absent when the story could not be read. */
  changes?: PlanGateFeatureView[]
  /** Why the story's planning run stopped outside its gate — its plan not applied. */
  stopped?: string
}

/** What the group plan reads of its group run: its legs and the projects it creates. */
export type GroupPlanRun = Pick<ProcessGroupRun, 'legs' | 'newProjects'>

/** What the group plan store holds. */
export type GroupPlanState = {
  view: GroupPlanView | undefined
  /** The group run's legs and new projects, for the order; absent until read, or when it could not be. */
  run?: GroupPlanRun
  loaded: boolean
  error: string | null
  /** The group-wide decision on its way, by its choice. */
  deciding?: 'approve' | 'request-changes'
  /** The action on its way, on one story or on the group. */
  acting?: GroupPlanActing
  /** How the person chose to publish new projects the gate shows, by project id; sent with the approval. */
  chosen?: Record<string, ProjectPublishing>
}
