import type { ProcessPark, ProcessParkChoice, ProcessRun } from 'thefactory-tools/types'
import { isProcessIntegrationStopPark, processHeldSendBackGateId } from 'thefactory-tools/utils'

import {
  ANSWER_AGENT_STEP_KINDS,
  ANSWER_FORM_CHOICES,
  ANSWER_NOTE_COPY,
  ANSWER_NOTE_TO_AGENT,
} from './processAnswerNoteConstants'
import type { ParkNoteReach } from './processAnswerNoteTypes'
import { parkAnswerIsMinor } from './processParkAnswers'
import type { ParkAnswerView } from './processParkAnswersTypes'
import { parkAnswerOpensNote, parkNoteCopy } from './processParkNote'
import type { ParkNoteCopy } from './processParkNoteTypes'

type StoppedRun = Pick<ProcessRun, 'status' | 'park' | 'plan' | 'ledger'>

/**
 * Where the host takes a note added to each answer of a run's stop: nowhere
 * for an answer that opens words or a form of its own, or ends the run; to the
 * agent that goes on, where it is told what the person said; else it is only
 * kept with the decision — on the attempt answered, or on the run itself for
 * an answer that never touches one. Pure.
 */
export function processAnswerNoteReach(
  run: StoppedRun,
): (offer: ProcessParkChoice) => ParkNoteReach | undefined {
  return (offer) => {
    const park = run.park
    if (!park || (!park.stepId && !isProcessIntegrationStopPark(run))) return undefined
    if (parkAnswerIsMinor(offer) || ANSWER_FORM_CHOICES.has(offer.choice)) return undefined
    if (parkAnswerOpensNote(offer, undefined)) return undefined
    return !leavesAttemptUntouched(run, park, offer) && toldTheAgent(run, park, offer)
      ? 'agent'
      : 'record'
  }
}

/** Whether the host answers this without writing the answer on the stopped attempt, whose words an agent is told. */
function leavesAttemptUntouched(
  run: StoppedRun,
  park: ProcessPark,
  { choice }: Pick<ProcessParkChoice, 'choice'>,
): boolean {
  const attempt = run.ledger.filter((entry) => entry.stepId === park.stepId).at(-1)
  return (
    !attempt ||
    park.pending?.continuesEntryId === attempt.id ||
    (park.reason === 'questions-spent' && choice === 'retry') ||
    processHeldSendBackGateId(run) !== undefined
  )
}

function toldTheAgent(
  run: StoppedRun,
  park: ProcessPark,
  { choice }: Pick<ProcessParkChoice, 'choice'>,
): boolean {
  const { ask, stepInFlight } = park
  if (choice === 'retry') return retryReachesAgent(run)
  if (ANSWER_NOTE_TO_AGENT.has(choice)) return true
  if (!ask) return false
  if (choice === 'resolved') return !stepInFlight || ask.kind === 'blocker'
  if (choice === 'allow' || choice === 'allow-site') return ask.items !== undefined && !stepInFlight
  return choice === 'delegate' || choice === 'update-base'
}

/** Only a step an agent works is told a new try's note, or the agent a spent loop sends the work back to. */
function retryReachesAgent({ park, plan }: StoppedRun): boolean {
  if (park?.reason === 'loop-exhausted' && park.loopId) return true
  const step = plan.steps.find((one) => one.id === park?.stepId)
  return step !== undefined && ANSWER_AGENT_STEP_KINDS.has(step.kind)
}

/** The composer's words for a note added to an answer: where it goes, sent under the answer's own name. Pure. */
export function parkAddedNoteCopy(
  answer: Pick<ParkAnswerView, 'offer' | 'label' | 'addsNote'>,
): ParkNoteCopy {
  const reach = answer.addsNote ?? 'record'
  if (reach === 'agent' && answer.offer.choice === 'retry')
    return parkNoteCopy('retry', answer.offer)
  return { prompt: ANSWER_NOTE_COPY[reach], submitLabel: answer.label }
}
