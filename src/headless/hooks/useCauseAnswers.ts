import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  causeCardsShown,
  causeMissedRuns,
  causeMissWhy,
  causeRunOffered,
  causesOffered,
  NO_CAUSE_ANSWERS,
  withCauseAnswer,
  withCauseReplies,
  withRunAnswer,
} from '../utils/causeAnswer'
import { supervisorCauseFor } from '../utils/supervisorCauseAsk'
import type { CauseAnswersSent, CauseCard, CauseMissedRun } from '../utils/causeAnswerTypes'
import type { SupervisorCauseAskView } from '../utils/supervisorCauseAskTypes'
import type { SupervisorAnswerView, SupervisorAskView } from '../utils/supervisorPanelTypes'

/**
 * Sends one run's answer. The promise a host returns is how that run took it:
 * rejected with the error the host was answered with, it says the run did not.
 * Nothing returned says nothing. `together` marks an answer given to several
 * runs at once: which of them missed it is said for the host, which says
 * nothing of its own.
 */
export type AnswerSupervisorAsk = (
  ask: SupervisorAskView,
  answer: SupervisorAnswerView,
  given?: { together: true },
) => Promise<unknown> | void

export type CauseAnswersInView = {
  /** The cards are in view. */
  shown: boolean
  /** Tell the person of a run that missed an answer while no card can. */
  onMissed: ((run: CauseMissedRun) => void) | undefined
}

export type UseCauseAnswers = {
  cards: CauseCard[]
  /** The causes with a run still to answer, for those runs alone. */
  offered: SupervisorCauseAskView[]
  /** Answer one run alone; how it went is the host's to say. */
  answerOne: ((ask: SupervisorAskView, answer: SupervisorAnswerView) => void) | undefined
  /** Give one answer to every run on a cause. */
  answerAll: (cause: SupervisorCauseAskView, answer: SupervisorAnswerView) => void
}

/**
 * The cause cards of the Asks list and what became of the answers given on
 * them, for as long as the list is there: each run's own stand, so answers may
 * overlap and the list be read again in between. A run is offered until it is
 * answered, and again when its answer did not go through; the card of an
 * answer for several stays while it is on its way, and after it while a run it
 * missed took none since. When its last run replies while the cards are out of
 * view, or gone, the host is told of each run that missed it instead, never both.
 */
export function useCauseAnswers(
  causes: readonly SupervisorCauseAskView[],
  onAnswer: AnswerSupervisorAsk | undefined,
  { shown, onMissed }: CauseAnswersInView,
): UseCauseAnswers {
  const [sent, setSent] = useState(NO_CAUSE_ANSWERS)
  const latest = useRef(sent)
  const change = useCallback((next: CauseAnswersSent) => {
    latest.current = next
    setSent(next)
  }, [])
  const inView = useRef(shown)
  const tell = useRef(onMissed)
  tell.current = onMissed
  useEffect(() => {
    inView.current = shown
    return () => {
      inView.current = false
    }
  }, [shown])
  const answerOne = useMemo(
    () =>
      onAnswer &&
      ((ask: SupervisorAskView, answer: SupervisorAnswerView) => {
        if (!causeRunOffered(latest.current, ask.key)) return
        const sending = onAnswer(ask, answer)
        if (!sending) return
        change(withRunAnswer(latest.current, ask.key, 'going'))
        void sending.then(
          () => change(withRunAnswer(latest.current, ask.key, 'taken')),
          (err: unknown) => change(withRunAnswer(latest.current, ask.key, causeMissWhy(err))),
        )
      }),
    [onAnswer, change],
  )
  const answerAll = useCallback(
    (asked: SupervisorCauseAskView, answer: SupervisorAnswerView) => {
      if (!onAnswer) return
      const cause = supervisorCauseFor(
        asked,
        asked.runs.filter(({ ask }) => causeRunOffered(latest.current, ask.key)),
      )
      const going = cause.runs.map(({ ask }) => ({
        ask,
        sending: onAnswer(ask, answer, { together: true }),
      }))
      if (!going.some(({ sending }) => sending)) return
      const { id, sent: next } = withCauseAnswer(latest.current, cause, answer.label)
      change(next)
      void Promise.all(
        going.map(async ({ ask, sending }) => {
          try {
            await sending
            return [ask.key, 'taken'] as const
          } catch (err) {
            return [ask.key, causeMissWhy(err)] as const
          }
        }),
      ).then((replies) => {
        const said = inView.current
        const settled = withCauseReplies(latest.current, id, Object.fromEntries(replies), said)
        change(settled)
        if (!said)
          causeMissedRuns(settled, settled.answers[id]!).forEach((run) => tell.current?.(run))
      })
    },
    [onAnswer, change],
  )
  const cards = useMemo(() => causeCardsShown(causes, sent), [causes, sent])
  const offered = useMemo(() => causesOffered(causes, sent), [causes, sent])
  return { cards, offered, answerOne, answerAll }
}
