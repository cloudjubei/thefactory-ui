import type { ProcessResumeChoice, ProcessRun } from 'thefactory-tools/types'

import type { ProcessRunAnswerRow, ProcessRunAnswersView } from './processRunAnswersTypes'
import { processDecidedByText, processDecisionView } from './processSignoffRecord'
import { PROCESS_SIGNOFF_STOP_ANSWER_VIEW } from './processSignoffRecordConstants'
import { RUN_DETAILS_COPY } from './runDetailsConstants'

type AnsweredRun = Pick<ProcessRun, 'id' | 'scope' | 'plan' | 'ledger' | 'stopAnswers'>

/**
 * Every answer given in a run, newest first: the ones its steps' attempts
 * keep and the ones only the run does, each with the step it was given at, who
 * gave it and its words. One without a time comes last, and one there are no
 * words for shows as it was given. What the host answered by itself is no one's answer.
 * `undefined` while none was given. Pure.
 */
export function processRunAnswers(run: AnsweredRun): ProcessRunAnswersView | undefined {
  const stepOf = (id: string | undefined) => run.plan.steps.find((step) => step.id === id)
  const rowOf = (
    key: string,
    view: Pick<ProcessRunAnswerRow, 'label' | 'tone'>,
    stepId: string | undefined,
    decidedBy: string | undefined,
    { at, note }: { at?: number; note?: string },
  ): ProcessRunAnswerRow => {
    const step = stepOf(stepId)?.name
    const words = note?.trim()
    return {
      key,
      ...view,
      ...(at !== undefined && Number.isFinite(at) ? { at } : {}),
      ...(step ? { step } : {}),
      ...(decidedBy ? { decidedBy } : {}),
      ...(words ? { note: words } : {}),
    }
  }
  const undecided = (choice: ProcessResumeChoice, stepId: string | undefined) =>
    choice === 'update-base' || stepOf(stepId)?.kind === 'gate'
      ? PROCESS_SIGNOFF_STOP_ANSWER_VIEW[choice]
      : undefined
  const rows = [
    ...run.ledger.flatMap(({ id, stepId, override }) =>
      override && !override.byHost
        ? [
            rowOf(
              id,
              processDecisionView(override.choice),
              stepId,
              processDecidedByText(run, override),
              override,
            ),
          ]
        : [],
    ),
    ...(run.stopAnswers ?? []).map((answer, at) =>
      rowOf(
        `stop:${at}`,
        undecided(answer.choice, answer.stepId) ?? processDecisionView(answer.choice),
        answer.stepId,
        answer.decision ? processDecidedByText(run, answer.decision) : undefined,
        answer,
      ),
    ),
  ].sort((a, b) => (b.at ?? -Infinity) - (a.at ?? -Infinity) || 0)
  if (rows.length === 0) return undefined
  return {
    title: RUN_DETAILS_COPY.answers,
    summary: RUN_DETAILS_COPY.answersGiven(rows.length),
    rows,
  }
}
