import type {
  ProcessIntegrationDecision,
  ProcessResumeChoice,
  ProofKind,
} from 'thefactory-tools/types'

import type { ParkAnswerKept } from '../utils/processParkAnswersTypes'
import type { StopRef } from '../utils/stopKeyTypes'

/** What a sign-off has open: its answers, the note a request for changes carries, or how approved work comes in. */
export type SignOffStep = 'idle' | 'note' | 'integration'

/** A decision and what goes with it. */
export type SignOffAnswer = [
  choice: ProcessResumeChoice,
  note?: string,
  integration?: ProcessIntegrationDecision,
  requestedProof?: readonly ProofKind[],
]

export type SignOffDecisionInput = {
  /** The stop being decided: what is open on it ends with it. */
  stop: StopRef | undefined
  /** The manager's answers, whose own words are not the person's. */
  manager: { answers: readonly { note?: string }[] } | undefined
  /** Sends a decision with when its card was opened; resolves `false` when refused. */
  onChoose:
    | ((
        choice: SignOffAnswer[0],
        note?: SignOffAnswer[1],
        integration?: SignOffAnswer[2],
        requestedProof?: SignOffAnswer[3],
        parkedAt?: number,
      ) => Promise<boolean>)
    | undefined
}

/** A run's own sign-off as it is decided. */
export type SignOffDecision = {
  step: SignOffStep
  setStep: (step: SignOffStep) => void
  /** The approval waiting on how the work comes in, with the words it had. */
  approving: ParkAnswerKept | undefined
  setApproving: (kept: ParkAnswerKept | undefined) => void
  decide: (...answer: SignOffAnswer) => void
}
