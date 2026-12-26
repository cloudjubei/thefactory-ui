import type { WorkScope } from 'thefactory-tools/types'

import type { ListStopsResponse } from '../api/generated'
import type { StopFindingView } from './stopFindingTypes'
import type { SupervisorAnswerView, SupervisorAskView } from './supervisorPanelTypes'

/** A cause two or more of a scope's stops share, as the stops route asks it as one. */
export type ScopeCauseAsk = ListStopsResponse['causes'][number]

/** A scope's stops and the causes they share, as one read gives them. */
export interface ScopeStopsRead {
  stops: ListStopsResponse['stops']
  causes: ScopeCauseAsk[]
}

/** Where the lead's manager's look into a cause stands, read live: since when, what it spent and its limit. */
export interface SupervisorCauseInvestigationView {
  state: 'looking' | 'found'
  startedAt: number
  endedAt?: number
  spentUsd: number
  budgetUsd?: number
}

/** One run waiting on a cause: its title, where it stopped, whether it leads, and its own ask to answer it alone. */
export interface SupervisorCauseRunView {
  runId: string
  rootRunId: string
  title: string
  where: string
  lead: boolean
  scope: WorkScope
  ask: SupervisorAskView
}

/** The known fault a cause is filed as: its line, and where it is filed. */
export interface SupervisorCauseFaultView {
  text: string
  seen: number
  line: string
}

/**
 * Stops of several runs on one cause, asked as one card: how many, the scope
 * and the cause, the known fault it is filed as, the manager's look into it,
 * the question with the finding and its evidence, the answers for all of
 * them — the pick first, worded for all — and the runs waiting.
 */
export interface SupervisorCauseAskView {
  key: string
  title: string
  sub: string
  count: number
  fault?: SupervisorCauseFaultView
  investigation?: SupervisorCauseInvestigationView
  question: string
  finding?: StopFindingView
  /** The pick first: while the manager looks, waiting for it. */
  answers: SupervisorCauseAnswerView[]
  runs: SupervisorCauseRunView[]
}

/** One answer for all the runs on a cause: worded for all of them, and the answer each run's own ask takes. */
export interface SupervisorCauseAnswerView {
  /** Its button's words for all of them, e.g. "Try again — all 3". */
  label: string
  /** The same answer for one run alone. */
  one: SupervisorAnswerView
  /** Waiting for the manager's look: nothing is sent. */
  waits?: true
}

/** A run's stop as the run's page asks it when other runs wait on its cause. */
export interface RunCauseGroupView {
  key: string
  count: number
  waitingLine: string
  fault?: SupervisorCauseFaultView
  /** The other runs' stops an answer for all of them also goes to. */
  others: Array<{ runId: string; parkedAt: number; title: string; scope: WorkScope }>
}

/** Who an answer on a run's page goes to: every run on its cause, or this one alone. */
export type RunCauseAnswerScope = 'all' | 'one'
