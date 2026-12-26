import type { WorkScope } from 'thefactory-tools/types'

import type { SupervisorCauseAskView } from './supervisorCauseAskTypes'

/** Why an answer for several runs missed one: its stop was no longer there, or the answer did not go through. */
export type CauseMissWhy = 'moved-on' | 'failed'

/** A run that did not take an answer given to several runs at once. */
export type CauseMissedRun = {
  runId: string
  title: string
  scope: WorkScope
  why: CauseMissWhy
}

/**
 * Where a run on a cause stands once it was answered. One never answered is
 * offered; `going` is on its way and `taken` arrived, neither offered again,
 * nor is one that had `moved-on`, as that stop is gone; one that `failed` is
 * offered again, and goes again when it is answered again.
 */
export type CauseRunStand = {
  how: 'going' | 'taken' | CauseMissWhy
  /** The last answer for several it was part of; an answer to it alone leaves it there. */
  answer?: number
  /** Its answer was given to it alone, so the card of the one for several has nothing on its way. */
  alone?: true
}

/** An answer for several runs, as it was sent. */
export type SentCauseAnswer = {
  id: number
  /** The card it was sent from, which stays its card. */
  card: string
  /** The cause with the runs it was sent to. */
  cause: SupervisorCauseAskView
  /** What the answer is called. */
  label: string
  /** The host told the person of the runs it missed, as no card could. */
  told?: true
}

/** Every answer given on the cause cards while the list is there, and where each run stands, by its ask. */
export type CauseAnswersSent = {
  answers: readonly SentCauseAnswer[]
  runs: Readonly<Record<string, CauseRunStand>>
}

/** An answer all the runs on a cause were sent: its name, how many took it — all, while it is on its way — and the runs it missed. */
export type CauseAnswered = { label: string; taken: number; missed: CauseMissedRun[] }

/** A cause's card in the Asks list. */
export type CauseCard = {
  key: string
  cause: SupervisorCauseAskView
  /** The answer that was sent to all its runs, and the ones it missed once every run answered. */
  answered?: CauseAnswered
}
