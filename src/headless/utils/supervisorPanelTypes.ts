import type {
  ProcessIntegrationMode,
  ProcessManagerInterventionCard,
  ProcessRunModel,
  WorkScope,
} from 'thefactory-tools/types'

import type { GetProjectSupervisorResponse, ListStopsResponse } from '../api/generated'
import type { FullAutoCardView } from './fullAutoCardTypes'
import type { LaunchAgentPick } from './launchAgentPickTypes'
import type { ManagerInterventionStanding } from './managerCardsTypes'

/** A scope's supervisor as its route answers: the switch, what it did, and its fallback model. */
export type SupervisorRecord = GetProjectSupervisorResponse

/** One thing the supervisor did, as its record keeps it. */
export type SupervisorAction = SupervisorRecord['actions'][number]

/** One stop in a scope, with what the supervisor makes of it. */
export type ScopeStop = ListStopsResponse['stops'][number]

/** One thing the supervisor did, as the manager's "Handled" card reads it. */
export interface SupervisorActionView {
  id: string
  at: number
  card: ProcessManagerInterventionCard
  standing: ManagerInterventionStanding
  runId?: string
  projectId?: string
}

/** One answer the supervisor prepared for a stop it hands over: approving a sign-off, with how the work comes in. */
export interface SupervisorAnswerView {
  choice: string
  label: string
  note?: string
  integration?: ProcessIntegrationMode
  recommended: boolean
}

/** What the supervisor's agent found on a stop, as its ask card shows it: the line, and the full text to open. */
export interface SupervisorFindingView {
  /** The work the stop is about is already built: flagged first. */
  alreadyBuilt: boolean
  label: string
  summary: string
  /** The full text, when it says more than the line. */
  why?: string
}

/** A stop the supervisor hands to the person, with its answers ready. */
export interface SupervisorAskView {
  key: string
  runId: string
  /** The stop this answers, as its `park.parkedAt`: sent with the answer so one the run already left changes nothing. */
  parkedAt: number
  rootRunId: string
  /** Who the stopped run is for: where its page is. */
  scope: WorkScope
  /** That scope in a word: the project's id, or the group's run. */
  scopeLabel: string
  title: string
  /** Where it stopped: the step, else the stop's reason. */
  where: string
  question: string
  /** Best first: the recommended answer, then the others. */
  answers: SupervisorAnswerView[]
  /** Tool calls in the run waiting on an approval. */
  toolAsks: number
  /** What the supervisor's agent found when it looked. */
  finding?: SupervisorFindingView
  /** The trigger full auto handed this stop over on, by its label. */
  trigger?: string
}

/** The Overseer's fallback model, as its chip picks it. */
export interface SupervisorFallbackView {
  /** The model set; absent when none is. */
  model?: ProcessRunModel
  /** What the chip shows: the model set as a launch pick; nothing picked when none is. */
  pick: LaunchAgentPick
}

/** What the person picked while it is on its way, over the record's. */
export interface SupervisorPanelPicks {
  enabled?: boolean
  /** A fallback model picked; `null` cleared it. */
  fallback?: ProcessRunModel | null
  /** Full-auto answers the person undid, by action id, while the undo is on its way. */
  undoing?: readonly string[]
}

/** The supervisor panel of one scope. */
export interface SupervisorPanelView {
  enabled: boolean
  switchLabel: string
  switchDetail: string
  /** The model it moves a run to on a credit or rate stop, when one is set. */
  fallbackLine?: string
  /** With a fallback set on the Overseer: what else runs on it. */
  fallbackUses?: string
  /** The Overseer's only: the fallback model and its picker. */
  fallback?: SupervisorFallbackView
  /** Newest first, full auto's answers aside. */
  actions: SupervisorActionView[]
  asks: SupervisorAskView[]
  /** What full auto answered and handed over, newest first. */
  fullAuto: FullAutoCardView[]
}
