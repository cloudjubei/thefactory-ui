import type { ProcessHandFinishTarget } from 'thefactory-tools/types'

/** What a person who finished a stopped step themselves sends: where the work is, where the run goes on, and what they did. */
export interface ProcessHandFinishDraft {
  commit: string
  toStepId: string
  note?: string
  /** The step is the whole run's ({@link ProcessHandFinishView.whole}), not this run's own. */
  whole?: boolean
}

/** At a nested run's stop on the run it is part of: the whole run's step holding it, and the whole run's later steps. */
export interface ProcessHandFinishWhole {
  /** The whole run's step holding the stopped run — a story's feature — by name. */
  stepName: string
  /** The whole run's later steps, in plan order: later features, then its own. */
  targets: ProcessHandFinishTarget[]
  /** The whole run's stop that mirrors this one. */
  parkedAt?: number
}

/** The "Finished it myself" offer at a stop: the step it settles, and what its form starts from. */
export interface ProcessHandFinishView {
  /** The stopped step, by name. */
  stepName: string
  /** The later steps the run may move to, in plan order. */
  targets: ProcessHandFinishTarget[]
  /** The commit the form starts from: the work branch's tip, when the run view read it. */
  commit: string
  /** The step the form starts on: the nearest one listed. */
  toStepId: string
  /** At a nested run's stop on the run it is part of: the whole run's later steps too. */
  whole?: ProcessHandFinishWhole
}
