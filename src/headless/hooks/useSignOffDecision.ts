import { useStopDraft, useStopDraftSent } from '../contexts/StopDraftsContext'
import type { ParkAnswerKept } from '../utils/processParkAnswersTypes'
import type {
  SignOffAnswer,
  SignOffDecision,
  SignOffDecisionInput,
  SignOffStep,
} from './useSignOffDecisionTypes'
import { useStopState } from './useStopState'

/**
 * A run's own sign-off as it is decided: what is open on it, for the stop it
 * was opened at alone, and the decision sent naming that stop. It starts over
 * once a decision went through, and stays as it was when refused.
 */
export function useSignOffDecision({
  stop,
  manager,
  onChoose,
}: SignOffDecisionInput): SignOffDecision {
  const at = (step: SignOffStep) => ({ step, openedAt: stop?.parkedAt })
  const [{ step, openedAt }, setAt] = useStopState(stop?.key, at('idle'))
  const [approving, setApproving] = useStopState<ParkAnswerKept | undefined>(stop?.key, undefined)
  const markSent = useStopDraftSent()
  useStopDraft({
    open: step === 'integration',
    words: manager?.answers.some((one) => one.note === approving?.note) ? '' : approving?.note,
  })
  const setStep = (next: SignOffStep) => setAt(at(next))
  const decide = (...[choice, note, integration, requestedProof]: SignOffAnswer) => {
    if (!onChoose) return
    const sending = onChoose(choice, note, integration, requestedProof, openedAt)
    markSent(sending)
    void sending.then((ok) => {
      if (!ok) return
      setStep('idle')
      setApproving(undefined)
    })
  }
  return { step, setStep, approving, setApproving, decide }
}
