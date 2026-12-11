import type { NeedsYouProofState } from '../utils/runNeedsYouViewTypes'

/** Nothing open, nothing being filed. */
export const NO_NEEDS_YOU_PROOF: NeedsYouProofState = {
  formFor: undefined,
  proving: {},
  errors: {},
}

/** The card's proof under way: its form closed, the card shown covered in `summary`'s words, its error cleared. Pure. */
export function startNeedsYouProof(
  state: NeedsYouProofState,
  cardId: string,
  summary: string,
): NeedsYouProofState {
  const { [cardId]: _cleared, ...errors } = state.errors
  return { formFor: undefined, proving: { ...state.proving, [cardId]: summary }, errors }
}

/** The card's proof answered: no longer shown covered by the form, and why when it failed. Pure. */
export function settleNeedsYouProof(
  state: NeedsYouProofState,
  cardId: string,
  error: string | undefined,
): NeedsYouProofState {
  const { [cardId]: _done, ...proving } = state.proving
  return { ...state, proving, errors: error ? { ...state.errors, [cardId]: error } : state.errors }
}
