import { useCallback, useRef, useState } from 'react'

import {
  runNeedsYouItemOffers,
  settleNeedsYouOfferChoice,
  startNeedsYouOfferChoice,
} from '../utils/runNeedsYouOffers'
import type {
  NeedsYouOfferChoice,
  RunNeedsYouOfferActions,
  RunNeedsYouOffers,
} from '../utils/runNeedsYouOffersTypes'
import { useRunNeedsYouItems } from './useRunNeedsYouItems'

/**
 * The placements a run's "Needs you" items offer, read with the items, and
 * choosing one: shown on its way at once, then left to the run once done, or
 * back with why it was refused. Without `actions`, nothing is read or offered.
 */
export function useRunNeedsYouOffers(
  actions: RunNeedsYouOfferActions | undefined,
): RunNeedsYouOffers {
  const items = useRunNeedsYouItems(actions?.runId)
  const [choices, setChoices] = useState<Readonly<Record<string, NeedsYouOfferChoice>>>({})
  const inFlight = useRef(new Set<string>())
  const onChoose = actions?.onChoose
  const offersOf = useCallback((itemId: string) => runNeedsYouItemOffers(items, itemId), [items])
  const choose = useCallback(
    (itemId: string, offer: number, title: string) => {
      if (!onChoose || inFlight.current.has(itemId)) return
      inFlight.current.add(itemId)
      setChoices((prev) => startNeedsYouOfferChoice(prev, itemId, title))
      void onChoose(itemId, offer).then((error) => {
        inFlight.current.delete(itemId)
        setChoices((prev) => settleNeedsYouOfferChoice(prev, itemId, error))
      })
    },
    [onChoose],
  )
  return { offersOf, choices, choose }
}
