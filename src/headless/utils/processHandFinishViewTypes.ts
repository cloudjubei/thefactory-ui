import type { ProcessHandFinishTarget } from 'thefactory-tools/types'

/** What a person who finished a stopped step themselves sends: where the work is, where the run goes on, and what they did. */
export interface ProcessHandFinishDraft {
  commit: string
  toStepId: string
  note?: string
}

/** The "Finished it myself" offer at a stop: the step it settles, and what its form starts from. */
export interface ProcessHandFinishView {
  /** The stopped step, by name. */
  stepName: string
  /** The later steps the run may move to, in plan order. */
  targets: ProcessHandFinishTarget[]
  /** The commit the form starts from: the work branch's tip, when the run view read it. */
  commit: string
  /** The step the form starts on: the sign-off when listed, else the last. */
  toStepId: string
}
