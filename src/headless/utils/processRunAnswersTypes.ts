import type { ProcessStatusTone } from './processView'

/** One answer given in a run: at which step, what it was, who gave it and in what words. */
export type ProcessRunAnswerRow = {
  key: string
  label: string
  tone: ProcessStatusTone
  /** The step the run stood at, when it stood at one. */
  step?: string
  decidedBy?: string
  /** When it was given; absent where the record does not say. */
  at?: number
  note?: string
}

/** Every answer given in a run, newest first, as its folded line in the run's details shows them. */
export type ProcessRunAnswersView = {
  title: string
  summary: string
  rows: ProcessRunAnswerRow[]
}
