import { useMemo } from 'react'
import type { ProcessManagerFullAutoCard } from 'thefactory-tools/types'

import { fullAutoChatCardView } from '../utils/fullAutoCard'
import type { FullAutoCardView } from '../utils/fullAutoCardTypes'
import { useProcessRun } from './useProcessRun'
import { useRunFullAuto } from './useRunFullAuto'

export type UseRunChatFullAuto = {
  view: FullAutoCardView
  /** Undo the answer; absent while the run's full-auto record cannot be reached. */
  undo?: (actionId: string) => void
  /** Why the last undo was refused, until the next one. */
  error?: string
}

/**
 * A full-auto answer a run's chat was told of, kept live off the top-level
 * run it was posted for (`processRunId`) and its scope's supervisor record:
 * an undo here or anywhere else shows at once, with what it reached.
 */
export function useRunChatFullAuto(
  card: ProcessManagerFullAutoCard,
  processRunId: string | undefined,
): UseRunChatFullAuto {
  const { run } = useProcessRun(processRunId)
  const fullAuto = useRunFullAuto(run ?? undefined)
  const cards = fullAuto?.cards
  const view = useMemo(
    () => fullAutoChatCardView(card, processRunId, cards ?? []),
    [card, processRunId, cards],
  )
  return {
    view,
    ...(fullAuto ? { undo: fullAuto.undo } : {}),
    ...(fullAuto?.error ? { error: fullAuto.error } : {}),
  }
}
