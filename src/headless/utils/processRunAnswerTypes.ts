import type { ProcessResumeChoice, ProcessRun } from 'thefactory-tools/types'

import type { PROCESS_FINISH_BY_HAND } from './processRunAnswerConstants'

/** What a stop is answered with: one of its choices, or the person's word that they finished its step themselves. */
export type ProcessAnswerChoice = ProcessResumeChoice | typeof PROCESS_FINISH_BY_HAND

/** An answer to a run's stop, sent and not answered by the host yet. */
export interface ProcessAnswerInFlight {
  choice: ProcessAnswerChoice
  /** With `retry`: the way on the stopped step offered that the person chose. */
  recovery?: string
  /** The answer that was pressed, by its key on the stop's card, where several are on its choice. */
  pressed?: string
  /** The stop it answers, by when the run stopped there. */
  parkedAt?: number
  /** With a step finished by hand: the later step the run moves to. */
  toStepId?: string
  /** With `approve`: no way of bringing the work in was chosen, as for work whose branch committed nothing. */
  wayless?: true
}

/** An answer on its way, with the run as it stood at the stop it answers. */
export interface ProcessRunAnswering<
  T extends ProcessRun = ProcessRun,
> extends ProcessAnswerInFlight {
  stopped: T
}

/** Hears that an answer started or ended. */
export type ProcessAnswersInFlightListener = () => void

/** Where on a stop's card an answer came from. */
export interface ProcessAnswerFrom {
  /** The answer that was pressed, by its key. */
  pressed?: string
  /** When the run stopped, as the card stood when it opened: the host refuses it for a later stop. */
  parkedAt?: number
}
