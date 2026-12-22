import type {
  ProcessIntegrationMode,
  ProcessManagerInterventionCard,
  ProcessManagerPickBy,
  WorkScope,
} from 'thefactory-tools/types'

import type { GetProjectSupervisorResponse, ListStopsResponse } from '../api/generated'
import type { FullAutoCardView } from './fullAutoCardTypes'
import type { ManagerInterventionStanding } from './managerCardsTypes'
import type { StopFindingView } from './stopFindingTypes'
import type { SupervisorCauseAskView } from './supervisorCauseAskTypes'

/** A scope's supervisor as its route answers: the switch and what it did. */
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
  /** On the recommended answer: who recommends it — the run's manager (“Manager’s pick”), or Overseer itself (“Suggested”). */
  pickBy?: ProcessManagerPickBy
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
  /** The manager's pick in its own words, when none of the answers carries it. */
  managerPick?: string
  /** Tool calls in the run waiting on an approval. */
  toolAsks: number
  /** What was found on the stop: the run's manager's finding, else what its plan shows already built. */
  finding?: StopFindingView
  /** The trigger full auto handed this stop over on, by its label. */
  trigger?: string
}

/** What the person picked while it is on its way, over the record's. */
export interface SupervisorPanelPicks {
  enabled?: boolean
  /** Full-auto answers the person undid, by action id, while the undo is on its way. */
  undoing?: readonly string[]
}

/** The supervisor panel of one scope. */
export interface SupervisorPanelView {
  enabled: boolean
  switchLabel: string
  switchDetail: string
  /** Newest first, full auto's answers aside. */
  actions: SupervisorActionView[]
  asks: SupervisorAskView[]
  /** The causes two or more stops share, each asked as one card; their stops are not among `asks`. */
  causeAsks: SupervisorCauseAskView[]
  /** What full auto answered and handed over, newest first. */
  fullAuto: FullAutoCardView[]
}
