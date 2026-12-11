import { useCallback, useMemo, useRef, useState } from 'react'

import { fileHostProof, hostProofSummary, hostProofUploads } from '../utils/hostProof'
import type { HostProofDraft } from '../utils/hostProofTypes'
import type {
  NeedsYouCard,
  NeedsYouProof,
  NeedsYouProofState,
  RunNeedsYouProofActions,
} from '../utils/runNeedsYouViewTypes'
import { NO_NEEDS_YOU_PROOF, settleNeedsYouProof, startNeedsYouProof } from './needsYouProofState'

/**
 * Proof from the person's own machine for a run's "Needs you" cards: one form
 * open at a time; filed against its item, the card shows covered at once and
 * the item is settled citing every file filed — put back with why when any of
 * it fails. `initial` is where it starts, as a showcase state shows it.
 */
export function useNeedsYouProof(
  actions: RunNeedsYouProofActions | undefined,
  initial?: Partial<NeedsYouProofState>,
): NeedsYouProof {
  const [state, setState] = useState<NeedsYouProofState>(() => ({
    ...NO_NEEDS_YOU_PROOF,
    ...initial,
  }))
  const inFlight = useRef(new Set<string>())
  const file = useCallback(
    (card: NeedsYouCard, draft: HostProofDraft) => {
      if (!actions || inFlight.current.has(card.id)) return
      inFlight.current.add(card.id)
      const summary = hostProofSummary(draft)
      setState((prev) => startNeedsYouProof(prev, card.id, summary))
      void fileHostProof(
        hostProofUploads(draft, { needsYouItemId: card.id }),
        actions.add,
        (evidenceIds) => actions.onSettle(card, evidenceIds, summary),
      ).then((filed) => {
        inFlight.current.delete(card.id)
        setState((prev) => settleNeedsYouProof(prev, card.id, filed.ok ? undefined : filed.error))
      })
    },
    [actions],
  )
  const open = useCallback(
    (cardId: string) => setState((prev) => ({ ...prev, formFor: cardId })),
    [],
  )
  const close = useCallback(() => setState((prev) => ({ ...prev, formFor: undefined })), [])
  return useMemo(() => ({ ...state, open, close, file }), [state, open, close, file])
}
