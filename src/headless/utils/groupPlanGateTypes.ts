import type { GetProcessGroupPlanResponse } from '../api/generated/types.gen'

import type { PlanGateFeatureView } from './planGateChangesTypes'
import type { StoryPlanGateView, StoryPlanRunPhase } from './storyPlanGateTypes'

/** A group run whose stories are being planned, as the host reads it. */
export type GroupPlanView = GetProcessGroupPlanResponse

/** Where a group's plan stands: as a story's, or stopped because a story's plan could not be applied. */
export type GroupPlanPhase = StoryPlanRunPhase | 'apply-failed'

/** One story of the group's plan, as its gate lists it. */
export type GroupPlanLegRow = {
  legId: string
  projectId: string
  projectName: string
  storyId: string
  title: string
  runId: string
  /** The story's plan as the gate shows it; absent once applied or discarded. */
  view?: StoryPlanGateView
  /** Each feature the plan adds or changes, field by field; absent when the story could not be read. */
  changes?: PlanGateFeatureView[]
  /** Why the story's planning run stopped outside its gate — its plan not applied. */
  stopped?: string
}

/** What the group plan store holds. */
export type GroupPlanState = {
  view: GroupPlanView | undefined
  loaded: boolean
  error: string | null
  /** The decision on its way, by its choice. */
  deciding?: 'approve' | 'request-changes' | 'reject'
}
