import type { ProcessGroupRun, ProjectPublishing } from 'thefactory-tools/types'

import type { GetProcessGroupPlanResponse } from '../api/generated/types.gen'

import type { PlanGateFeatureView } from './planGateChangesTypes'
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

/** Where one story's plan stands in its group: approved, rejected, or still waiting. */
export type GroupPlanLegStanding = GroupPlanLegView['standing']

/** What the person can do to one story of the group's plan. */
export type GroupPlanLegAction = 'reject' | 'replan' | 'remove'

/** What the person can do at the group's plan gate besides its group-wide answers. */
export type GroupPlanAction = GroupPlanLegAction | 'run-approved'

/** The action on its way: on one story, or on the group. */
export type GroupPlanActing = { action: GroupPlanAction; legId?: string }

/** What the person is asked before an action goes: a question, the stories it names, and its two buttons. */
export type GroupPlanConfirmView = {
  question: string
  /** Each group of stories the action names, under its label. */
  lists: Array<{ label: string; names: string[] }>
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
}

/** One story of the group's plan, as its gate lists it. */
export type GroupPlanLegRow = {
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
  /** Reject at its gate; Replan and Remove once rejected. */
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
